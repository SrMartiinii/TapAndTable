import { createContext } from 'react';

// Objeto de contexto de la sesión. Va en su propio archivo para que
// AuthContext.jsx solo exporte componentes (lo exige el recargado en caliente de Vite).
export const AuthContext = createContext(null);
