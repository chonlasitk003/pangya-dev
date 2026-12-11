import { GameScene } from './components/scene/GameScene';
import { GameHUD } from './components/ui/GameHUD';

export function App() {
  return (
    <main className="relative w-screen h-screen overflow-hidden bg-sky-200">
      <GameScene />
      <GameHUD />
    </main>
  );
}

export default App;
