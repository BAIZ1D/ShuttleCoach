import { CourtCanvas } from './components/CourtCanvas';

export default function App() {
  return (
    <main className="h-[100dvh] w-full overflow-hidden relative select-none bg-[#14532D] flex items-center justify-center">
      <div className="w-full h-full flex items-center justify-center">
        <CourtCanvas theme="green" />
      </div>
    </main>
  );
}
