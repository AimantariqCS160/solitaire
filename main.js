// Main Application Entry Point

import GameState from './gameState.js';
import MoveManager from './moves.js';
import Renderer from './renderer.js';
import InteractionManager from './interactions.js';

// Wait for DOM to load
document.addEventListener('DOMContentLoaded', () => {
    // Gather DOM elements
    const elements = {
        stockSlot: document.getElementById('stock-slot'),
        wasteSlot: document.getElementById('waste-slot'),
        tableauEl: document.getElementById('tableau'),
        foundationsEl: document.getElementById('foundations'),
        movesEl: document.getElementById('moves'),
        timerEl: document.getElementById('timer'),
        newBtn: document.getElementById('newBtn'),
        undoBtn: document.getElementById('undoBtn'),
        winRoot: document.getElementById('win-root')
    };
    
    // Initialize game components
    const gameState = new GameState();
    const moveManager = new MoveManager(gameState);
    const renderer = new Renderer(elements, gameState);
    const interactionManager = new InteractionManager(renderer, moveManager);
    
    // Setup event listeners
    interactionManager.setupEventListeners(elements);
    
    // Start new game
    gameState.newGame();
    renderer.renderAll();
    interactionManager.attachCardListeners();
    
    // Start timer
    gameState.startTimer((seconds) => {
        renderer.updateTimer(seconds);
    });
});

// Export for potential external use
export { GameState, MoveManager, Renderer, InteractionManager };