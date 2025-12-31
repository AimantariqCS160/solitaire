// Game State Management

import { ArrayList, Stack, Queue, LinkedList, Dictionary } from './dataStructures.js';
import { Card, SUITS, buildDeckList, shuffleArrayList } from './deck.js';

class GameState {
    constructor() {
        this.deck = new ArrayList();
        this.stock = new Queue();
        this.waste = new Stack();
        this.foundations = new Dictionary();
        this.tableau = [];
        this.cardMap = new Dictionary();
        this.history = new ArrayList();
        this.moves = 0;
        this.secondsElapsed = 0;
        this.timerInterval = null;
    }
    
    initialize() {
        // Initialize foundations (one stack per suit)
        for (const s of SUITS) {
            this.foundations.set(s, new Stack());
        }
        
        // Initialize tableau (7 columns)
        this.tableau = [];
        for (let i = 0; i < 7; i++) {
            this.tableau.push(new LinkedList());
        }
        
        this.cardMap = new Dictionary();
        this.history = new ArrayList();
        this.moves = 0;
        this.secondsElapsed = 0;
    }
    
    newGame() {
        this.initialize();
        
        // Build and shuffle deck
        this.deck = buildDeckList(ArrayList);
        shuffleArrayList(this.deck);
        
        // Load stock
        this.stock.clear();
        for (let i = 0; i < this.deck.size(); i++) {
            const c = this.deck.get(i);
            c.faceUp = false;
            this.stock.enqueue(c);
            this.cardMap.set(c.code, { pile: 'stock', faceUp: false });
        }
        
        // Deal to tableau
        for (let c = 0; c < 7; c++) {
            for (let k = 0; k <= c; k++) {
                const card = this.stock.dequeue();
                card.faceUp = (k === c);
                this.tableau[c].append(card);
                this.cardMap.set(card.code, { 
                    pile: 'tableau' + c, 
                    faceUp: card.faceUp 
                });
            }
        }
        
        this.waste.clear();
    }
    
    // Stock operations
    drawFromStock() {
        if (this.stock.isEmpty()) {
            return this.recycleWaste();
        }
        
        const drawCount = Math.min(3, this.stock.size());
        const drawn = [];
        
        for (let i = 0; i < drawCount; i++) {
            const card = this.stock.dequeue();
            card.faceUp = true;
            this.waste.push(card);
            this.cardMap.set(card.code, { pile: 'waste', faceUp: true });
            drawn.push(card);
        }
        
        this.history.add({
            type: 'draw',
            drawnCount: drawn.length,
            drawn: drawn.map(c => new Card(c.suit, c.rank, c.faceUp))
        });
        
        this.moves++;
        return true;
    }
    
    recycleWaste() {
        if (this.waste.isEmpty()) return false;
        
        const arr = this.waste.toArray();
        this.history.add({
            type: 'recycle',
            cards: arr.map(c => new Card(c.suit, c.rank, c.faceUp))
        });
        
        this.waste.clear();
        
        // Enqueue reversed
        for (let i = arr.length - 1; i >= 0; i--) {
            const card = arr[i];
            card.faceUp = false;
            this.stock.enqueue(card);
            this.cardMap.set(card.code, { pile: 'stock', faceUp: false });
        }
        
        return true;
    }
    
    // Game rules
    canPlaceOnTableau(movingTop, destTop) {
        if (!movingTop) return false;
        if (!destTop) return movingTop.rank === 13; // King on empty
        if (!destTop.faceUp) return false;
        if (movingTop.isRed() === destTop.isRed()) return false;
        return movingTop.rank === destTop.rank - 1;
    }
    
    canPlaceOnFoundation(card, suit) {
        const pile = this.foundations.get(suit);
        if (!pile) return false;
        if (card.suit !== suit) return false;
        if (pile.size() === 0) return card.rank === 1;
        const top = pile.peek();
        return card.rank === top.rank + 1;
    }
    
    // Post-move cleanup
    flipTopCards() {
        for (let c = 0; c < 7; c++) {
            const pile = this.tableau[c];
            const arr = pile.toArray();
            if (arr.length > 0) {
                const last = arr[arr.length - 1];
                if (!last.faceUp) {
                    last.faceUp = true;
                    this.cardMap.set(last.code, { 
                        pile: 'tableau' + c, 
                        faceUp: true 
                    });
                }
            }
        }
    }
    
    // Win check
    checkWin() {
        let total = 0;
        for (const s of SUITS) {
            total += this.foundations.get(s).size();
        }
        return total === 52;
    }
    
    // Timer methods
    startTimer(callback) {
        if (this.timerInterval) clearInterval(this.timerInterval);
        this.timerInterval = setInterval(() => {
            this.secondsElapsed++;
            if (callback) callback(this.secondsElapsed);
        }, 1000);
    }
    
    resetTimer() {
        if (this.timerInterval) clearInterval(this.timerInterval);
        this.timerInterval = null;
        this.secondsElapsed = 0;
    }
}

export default GameState;