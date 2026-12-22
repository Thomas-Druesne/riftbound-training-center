"""Policy / value network and batching of encoded decisions.

Tokens (visible cards: learned card embedding + zone / owner / battlefield + stats) and one global token go through
a small Transformer. Each legal action is scored by an MLP over [global output, action kind, card id, destination,
flags, the output of the first card it refers to, the mean of all cards it refers to] (policy logits); the global
output also gives the win chance (value).
"""
import numpy as np
import torch
import torch.nn as nn

from encode import ATYPES, N_AFLAG, N_FEAT, N_GLOB, SEL, ZONES, n_cards


class Net(nn.Module):
    def __init__(self, d=128, layers=3, heads=4, cards=None):
        super().__init__()
        self.cfg = dict(d=d, layers=layers, heads=heads, cards=cards or n_cards())
        self.card = nn.Embedding(self.cfg['cards'], 64)
        self.zone = nn.Embedding(len(ZONES), 16)
        self.owner = nn.Embedding(3, 8)
        self.bf = nn.Embedding(5, 8)
        self.feat = nn.Linear(N_FEAT, 64)
        self.tok = nn.Linear(64 + 16 + 8 + 8 + 64, d)
        self.glob = nn.Linear(N_GLOB, d)
        layer = nn.TransformerEncoderLayer(d, heads, 4 * d, dropout=0.0, batch_first=True, norm_first=True)
        self.enc = nn.TransformerEncoder(layer, layers, enable_nested_tensor=False)
        self.norm = nn.LayerNorm(d)
        self.atype = nn.Embedding(len(ATYPES) + 1, 32)
        self.dest = nn.Embedding(6, 16)
        self.aflag = nn.Linear(N_AFLAG, 16)
        self.act = nn.Sequential(nn.Linear(d + 32 + 64 + 16 + 16 + 2 * d, 256), nn.ReLU(), nn.Linear(256, 128), nn.ReLU(), nn.Linear(128, 1))
        self.value = nn.Sequential(nn.Linear(d, 128), nn.ReLU(), nn.Linear(128, 1))

    def forward(self, b):
        cid, zi, ft, tmask, g = b['cid'], b['zi'], b['ft'], b['tmask'], b['g']
        x = torch.cat([self.card(cid), self.zone(zi[..., 0]), self.owner(zi[..., 1]), self.bf(zi[..., 2]), self.feat(ft / 10)], -1)
        x = torch.cat([self.glob(g)[:, None], self.tok(x)], 1)  # position 0: the global token
        pad = torch.cat([torch.zeros_like(tmask[:, :1]), tmask], 1)
        h = self.norm(self.enc(x, src_key_padding_mask=pad))
        h = h.masked_fill(pad[..., None], 0)
        st = h[:, 0]
        ai, af, amask = b['ai'], b['af'], b['amask']
        B, A, _ = ai.shape
        refs = ai[..., 3:].long()  # token index + 1 = position in h (0: none -> global token, masked out of the mean)
        hr = torch.gather(h[:, None].expand(B, A, h.shape[1], h.shape[2]), 2, refs[..., None].expand(B, A, SEL, h.shape[2]))
        rm = (refs > 0).float()[..., None]
        first = hr[:, :, 0] * rm[:, :, 0]
        mean = (hr * rm).sum(2) / rm.sum(2).clamp(min=1)
        z = torch.cat([st[:, None].expand(B, A, st.shape[-1]), self.atype(ai[..., 0].long()), self.card(ai[..., 1].long()),
                       self.dest(ai[..., 2].long()), self.aflag(af), first, mean], -1)
        logits = self.act(z).squeeze(-1).masked_fill(amask, -1e9)
        return logits, self.value(st).squeeze(-1)


class Data:
    """Encoded decisions in memory (ragged arrays from dataset.py / selfplay), padded into batches on demand."""

    def __init__(self, parts):
        cat = lambda k: np.concatenate([p[k] for p in parts])  # noqa: E731
        self.cid, self.zi, self.ft, self.ai, self.af = cat('cid'), cat('zi'), cat('ft'), cat('ai'), cat('af')
        self.g = cat('g')
        tofs, aofs, t0, a0 = [], [], 0, 0
        for p in parts:
            tofs.append(p['toff'][:-1] + t0)
            aofs.append(p['aoff'][:-1] + a0)
            t0 += p['toff'][-1]
            a0 += p['aoff'][-1]
        self.toff = np.concatenate(tofs + [[t0]]).astype(np.int64)
        self.aoff = np.concatenate(aofs + [[a0]]).astype(np.int64)
        self.extra = {k: cat(k) for k in parts[0] if k not in ('cid', 'zi', 'ft', 'ai', 'af', 'g', 'toff', 'aoff')}
        self.n = len(self.g)

    def batch(self, idx, device):
        idx = np.asarray(idx)
        t0, nt = self.toff[idx], self.toff[idx + 1] - self.toff[idx]
        a0, na = self.aoff[idx], self.aoff[idx + 1] - self.aoff[idx]
        T, A = max(1, int(nt.max())), max(1, int(na.max()))
        tr = np.arange(T)[None]
        tm = tr >= nt[:, None]
        ti = np.minimum(t0[:, None] + tr, len(self.cid) - 1)
        ar = np.arange(A)[None]
        am = ar >= na[:, None]
        aj = np.minimum(a0[:, None] + ar, len(self.ai) - 1)
        cid = np.where(tm, 0, self.cid[ti])
        zi = np.where(tm[..., None], 0, self.zi[ti])
        ft = np.where(tm[..., None], 0, self.ft[ti])
        ai = np.where(am[..., None], 0, self.ai[aj])
        af = np.where(am[..., None], 0, self.af[aj])
        t = lambda x, dt: torch.from_numpy(np.ascontiguousarray(x)).to(device=device, dtype=dt, non_blocking=True)  # noqa: E731
        out = dict(cid=t(cid, torch.long), zi=t(zi, torch.long), ft=t(ft, torch.float32), tmask=t(tm, torch.bool),
                   g=t(self.g[idx], torch.float32), ai=t(ai, torch.long), af=t(af, torch.float32), amask=t(am, torch.bool))
        for k, v in self.extra.items():
            out[k] = t(v[idx], torch.float32 if v.dtype.kind == 'f' else torch.long)
        return out


def single(rec, device='cpu'):
    """A batch of one decision from encode.encode()."""
    return batch([rec], device)


def batch(recs, device='cpu'):
    """A batch of decisions from encode.encode()."""
    return Data([_part(r) for r in recs]).batch(range(len(recs)), device)


def _part(rec):
    return dict(cid=rec['cid'][:rec['nt']], zi=rec['zi'][:rec['nt']], ft=rec['ft'][:rec['nt']], toff=np.array([0, rec['nt']]),
                g=rec['g'][None], ai=rec['ai'], af=rec['af'], aoff=np.array([0, len(rec['ai'])]))


def save(net, path, **meta):
    torch.save(dict(cfg=net.cfg, state=net.state_dict(), meta=meta), path)


def load(path, device='cpu'):
    ck = torch.load(path, map_location=device, weights_only=False)
    net = Net(**ck['cfg']).to(device)
    net.load_state_dict(ck['state'])
    net.meta = ck.get('meta', {})
    return net
