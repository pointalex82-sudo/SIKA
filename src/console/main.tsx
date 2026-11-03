import { createRoot } from 'react-dom/client';
import ConsoleApp from './ConsoleApp';
import '../index.css';

createRoot(document.getElementById('console-root')!).render(<ConsoleApp />);

