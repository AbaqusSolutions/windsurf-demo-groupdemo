import { gameState } from './gameState.js';
import { getDistance, getSize, getRandomPosition, findSafeSpawnLocation } from './utils.js';
import { FOOD_SIZE, FOOD_SCORE, COLLISION_THRESHOLD, FOOD_COUNT, AI_COUNT, STARTING_SCORE, WORLD_SIZE } from './config.js';
import { respawnAI } from './entities.js';

function consumeFood(entities) {
    for (const entity of entities) {
        gameState.food = gameState.food.filter(food => {
            const distance = getDistance(entity, food);
            const entitySize = getSize(entity.score);
            if (distance < entitySize + FOOD_SIZE) {
                entity.score += FOOD_SCORE;
                return false;
            }
            return true;
        });
    }
}

function detectEntityCollisions(groupA, groupB, { sameGroup = false, immediateBScore = false } = {}) {
    const removeA = new Set();
    const removeB = sameGroup ? removeA : new Set();
    const scoreGainsA = new Map();
    const scoreGainsB = sameGroup ? scoreGainsA : new Map();

    for (let i = 0; i < groupA.length; i++) {
        if (removeA.has(i)) continue;
        const jStart = sameGroup ? i + 1 : 0;
        for (let j = jStart; j < groupB.length; j++) {
            if (removeB.has(j)) continue;

            const entityA = groupA[i];
            const entityB = groupB[j];
            const distance = getDistance(entityA, entityB);
            const sizeA = getSize(entityA.score);
            const sizeB = getSize(entityB.score);

            if (distance < sizeA + sizeB) {
                if (sizeA > sizeB * COLLISION_THRESHOLD) {
                    const currentGain = scoreGainsA.get(i) || 0;
                    scoreGainsA.set(i, currentGain + entityB.score + 100);
                    removeB.add(j);
                } else if (sizeB > sizeA * COLLISION_THRESHOLD) {
                    if (immediateBScore) {
                        entityB.score += entityA.score + 100;
                    } else {
                        const currentGain = scoreGainsB.get(j) || 0;
                        scoreGainsB.set(j, currentGain + entityA.score + 100);
                    }
                    removeA.add(i);
                    break;
                }
            }
        }
    }

    return { removeA, removeB, scoreGainsA, scoreGainsB };
}

function applyAndRemove(entities, toRemove, scoreGains) {
    scoreGains.forEach((gain, index) => {
        if (!toRemove.has(index)) {
            entities[index].score += gain;
        }
    });
    [...toRemove].sort((a, b) => b - a).forEach(index => {
        entities.splice(index, 1);
    });
}

export function handleFoodCollisions() {
    consumeFood(gameState.playerCells);
    consumeFood(gameState.aiPlayers);
}

export function handlePlayerAICollisions() {
    const { removeA, removeB, scoreGainsA } = detectEntityCollisions(
        gameState.playerCells, gameState.aiPlayers, { immediateBScore: true }
    );

    applyAndRemove(gameState.aiPlayers, removeB, new Map());
    applyAndRemove(gameState.playerCells, removeA, scoreGainsA);

    if (gameState.playerCells.length === 0) {
        const safePos = findSafeSpawnLocation(gameState);
        gameState.playerCells.push({
            x: safePos.x,
            y: safePos.y,
            score: STARTING_SCORE,
            velocityX: 0,
            velocityY: 0
        });
    }
}

export function handleAIAICollisions() {
    const { removeA, scoreGainsA } = detectEntityCollisions(
        gameState.aiPlayers, gameState.aiPlayers, { sameGroup: true }
    );

    applyAndRemove(gameState.aiPlayers, removeA, scoreGainsA);
}

export function respawnEntities() {
    // Respawn food if needed
    while (gameState.food.length < FOOD_COUNT) {
        const pos = getRandomPosition();
        gameState.food.push({
            x: pos.x,
            y: pos.y,
            color: `hsl(${Math.random() * 360}, 50%, 50%)`
        });
    }

    // Respawn AI players if needed
    while (gameState.aiPlayers.length < AI_COUNT) {
        const safePos = findSafeSpawnLocation(gameState);
        const newAI = respawnAI();
        newAI.x = safePos.x;
        newAI.y = safePos.y;
        gameState.aiPlayers.push(newAI);
    }

    // Ensure player has at least one cell
    if (gameState.playerCells.length === 0) {
        const safePos = findSafeSpawnLocation(gameState);
        gameState.playerCells.push({
            x: safePos.x,
            y: safePos.y,
            score: STARTING_SCORE,
            velocityX: 0,
            velocityY: 0
        });
    }
}
