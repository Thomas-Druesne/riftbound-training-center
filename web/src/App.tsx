// Root: every screen stays mounted (they fade with .screen.active), overlays on top.
import { useEffect } from 'react';
import { S, useApp, local } from './lib';
import { Title, Menu, Decks, LobbyScreen, TourScreen } from './Screens';
import { Game, Arrows } from './Board';
import { Modal, Toast, Banner, Zoom, ContextMenu, MuteButton, OptionsButton } from './ui';
import { RevealPop, BaronIntro } from './Overlays';
import { connect, reconnect } from './sync';
import { loadCards, loadDecks } from './cards';
import { bump } from './lib';

export function App() {
  useApp();
  useEffect(() => {
    (async () => {
      await loadCards(); bump();
      await loadDecks(); bump();
      connect(local.get('room', null), local.get('seat', null), local.get('key', null)); // silently rejoin after a page reload
    })();
  }, []);
  return <>
    <Title />
    <Menu />
    <Decks />
    <LobbyScreen />
    <TourScreen />
    <section id="scr-game" className={'screen' + (S.screen === 'game' ? ' active' : '')}>
      <Game />
      <Banner />
    </section>
    <ContextMenu />
    <Modal />
    <Toast />
    <MuteButton fixed />
    <OptionsButton fixed onAiHand={reconnect} />
    <Zoom />
    <Arrows />
    <RevealPop />
    <BaronIntro />
  </>;
}
