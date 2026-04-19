import { WORLD_SIZE, STARTING_SCORE } from './config.js';
import { createPlayerCell } from './entities.js';

export const gameState = {
    playerCells: [createPlayerCell(WORLD_SIZE / 2, WORLD_SIZE / 2, STARTING_SCORE)],
    playerName: 'Windsurf',
    camera: {
        x: 0,
        y: 0
    },
    food: [],
    aiPlayers: []
};

export const mouse = { x: 0, y: 0 };
