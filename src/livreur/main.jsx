import React from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/admin.css';
import '../styles/livreur.css';
import LivreurApp from './LivreurApp.jsx';

createRoot(document.getElementById('root')).render(<LivreurApp />);
