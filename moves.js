// // Move Management and Undo System

// import { Card } from './deck.js';
// import { Stack, Queue, LinkedList } from './dataStructures.js';

// class MoveManager {
//     constructor(gameState) {
//         this.gameState = gameState;
//         this.picked = null;
//     }
    
//     // Picking operations
//     pickFromWaste(index) {
//         const arr = this.gameState.waste.toArray();
//         if (index < 0 || index >= arr.length) return false;
//         if (index < arr.length - 3) return false;
        
//         const card = arr[index];
//         const list = new LinkedList();
//         list.append(card);
        
//         this.picked = { 
//             area: 'waste', 
//             index, 
//             list, 
//             cards: [card] 
//         };
//         return true;
//     }
    
//     pickFromTableau(col, idx) {
//         if (col < 0 || col > 6) return false;
        
//         const pile = this.gameState.tableau[col];
//         const node = pile.getNode(idx);
//         if (!node || !node.v.faceUp) return false;
        
//         // Create sublist and restore
//         const sub = pile.removeSublist(idx);
//         pile.appendList(sub);
        
//         const arr = sub.toArray();
//         const pickList = new LinkedList();
//         for (let i = 0; i < arr.length; i++) {
//             pickList.append(arr[i]);
//         }
        
//         this.picked = { 
//             area: 'tableau', 
//             col, 
//             index: idx, 
//             list: pickList, 
//             cards: arr.slice() 
//         };
//         return true;
//     }
    
//     clearPicked() {
//         this.picked = null;
//     }
    
//     // Commit remove picked cards
//     commitRemovePicked() {
//     if (!this.picked) return;

//     if (this.picked.area === 'waste') {
//         const temp = new Stack();
//         const removed = [];

//         // Pop until we find the picked card
//         while (!this.gameState.waste.isEmpty()) {
//             const top = this.gameState.waste.pop();
//             if (top === this.picked.cards[0]) {
//                 break;
//             }
//             temp.push(top);
//         }

//         while (!temp.isEmpty()) {
//             this.gameState.waste.push(temp.pop());
//         }
//     } 
//     else if (this.picked.area === 'tableau') {
//         this.gameState.tableau[this.picked.col].removeSublist(this.picked.index);
//     }
// }

//     // Place operations
//     placeOnFoundation(suit) {
//         if (!this.picked || this.picked.cards.length !== 1) return false;
        
//         const card = this.picked.cards[0];
//         if (!this.gameState.canPlaceOnFoundation(card, suit)) return false;
        
//         const fstack = this.gameState.foundations.get(suit);
        
//         // Record history
//         this.gameState.history.add({
//             type: 'move',
//             from: { ...this.picked },
//             to: { type: 'foundation', suit },
//             moved: this.picked.cards.map(c => new Card(c.suit, c.rank, c.faceUp))
//         });
        
//         this.commitRemovePicked();
//         card.faceUp = true;
//         fstack.push(card);
//         this.gameState.cardMap.set(card.code, { 
//             pile: 'foundation' + suit, 
//             faceUp: true 
//         });
        
//         this.picked = null;
//         this.gameState.moves++;
//         return true;
//     }
    
//     placeOnTableau(destCol) {
//         if (!this.picked) return false;
        
//         const arr = this.gameState.tableau[destCol].toArray();
//         const destTop = arr.length ? arr[arr.length - 1] : null;
        
//         if (!this.gameState.canPlaceOnTableau(this.picked.cards[0], destTop)) {
//             return false;
//         }
        
//         // Record history
//         const movedCopy = this.picked.cards.map(c => 
//             new Card(c.suit, c.rank, c.faceUp)
//         );
//         this.gameState.history.add({
//             type: 'move',
//             from: { ...this.picked },
//             to: { type: 'tableau', col: destCol },
//             moved: movedCopy
//         });
        
//         this.commitRemovePicked();
//         this.gameState.tableau[destCol].appendList(this.picked.list);
        
//         let arrMoved = this.gameState.tableau[destCol].toArray();
//         for (let i = arrMoved.length - this.picked.cards.length; i < arrMoved.length; i++) {
//             arrMoved[i].faceUp = true;
//             this.gameState.cardMap.set(arrMoved[i].code, { 
//                 pile: 'tableau' + destCol, 
//                 faceUp: true 
//             });
//         }
        
//         this.picked = null;
//         this.gameState.moves++;
//         return true;
//     }
    
//     // Auto-move to foundation
//     autoMoveToFoundation(area, dataset) {
//         let card = null, srcInfo = null;
        
//         if (area === 'waste' && !this.gameState.waste.isEmpty()) {
//             const idx = parseInt(dataset.index, 10);
//             const arr = this.gameState.waste.toArray();
//             if (idx !== arr.length - 1) return false;
//             card = arr[idx];
//             srcInfo = { area: 'waste', index: idx };
//         } else if (area === 'tableau') {
//             const col = parseInt(dataset.col, 10);
//             const idx = parseInt(dataset.index, 10);
//             const arr = this.gameState.tableau[col].toArray();
//             if (idx !== arr.length - 1) return false;
//             card = arr[idx];
//             srcInfo = { area: 'tableau', col, index: idx };
//         }
        
//         if (!card) return false;
        
//         for (const s of ['♠', '♥', '♦', '♣']) {
//             if (this.gameState.canPlaceOnFoundation(card, s)) {
//                 this.picked = { 
//                     ...srcInfo, 
//                     list: null, 
//                     cards: [card] 
//                 };
//                 return this.placeOnFoundation(s);
//             }
//         }
        
//         return false;
//     }
    
// // Undo System 
// undo() {
//     if (this.gameState.history.size() === 0) return false;

//     const rec = this.gameState.history.popBack();
//     if (!rec) return false;

//     switch (rec.type) {
//         case 'draw': return this.undoDraw(rec);
//         case 'recycle': return this.undoRecycle(rec);
//         case 'move': return this.undoMove(rec);
//         default: return false;
//     }
// }

// undoDraw(rec) {
//     const n = rec.drawnCount;
//     const removed = [];

//     // Remove drawn cards from waste
//     for (let i = 0; i < n; i++) {
//         const c = this.gameState.waste.pop();
//         if (!c) break;
//         removed.push(c);
//     }

//     // Rebuild stock: put removed cards back at front in original order
//     const remaining = this.gameState.stock.toArray();
//     const newQ = new Queue();

//     for (let i = removed.length - 1; i >= 0; i--) {
//         const c = removed[i];
//         c.faceUp = false;
//         newQ.enqueue(c);
//         this.gameState.cardMap.set(c.code, { pile: 'stock', faceUp: false });
//     }

//     for (const c of remaining) {
//         newQ.enqueue(c);
//     }

//     this.gameState.stock = newQ;
//     return true;
// }

// undoRecycle(rec) {
//     const cards = rec.cards;
//     if (!cards || cards.length === 0) return false;

//     for (let i = 0; i < cards.length; i++) {
//         this.gameState.stock.dequeue();
//     }

//     for (const c of cards) {
//         c.faceUp = true;
//         this.gameState.waste.push(c);
//         this.gameState.cardMap.set(c.code, { pile: 'waste', faceUp: true });
//     }

//     return true;
// }

// undoMove(rec) {
//     const moved = rec.moved;
//     const from = rec.from;
//     const to = rec.to;

//     // Undo move from tableau/waste to foundation
//     if (to.type === 'foundation') {
//         const suit = to.suit;
//         const foundation = this.gameState.foundations.get(suit);
//         const returned = [];

//         // Remove cards that were placed on foundation
//         for (let i = 0; i < moved.length; i++) {
//             const c = foundation.pop();
//             if (!c) break;
//             returned.unshift(c);
//         }

//         // Restore to original pile
//         if (from.area === 'waste') {
//             for (const c of returned) {
//                 c.faceUp = true;
//                 this.gameState.waste.push(c);
//                 this.gameState.cardMap.set(c.code, { pile: 'waste', faceUp: true });
//             }
//         } else if (from.area === 'tableau') {
//             const col = from.col;
//             for (const c of returned) {
//                 this.gameState.tableau[col].append(c);
//                 c.faceUp = true;
//                 this.gameState.cardMap.set(c.code, { pile: 'tableau' + col, faceUp: true });
//             }
//         }

//         // If move flipped a card, flip it back
//         if (rec.flippedCard) {
//             rec.flippedCard.faceUp = false;
//             this.gameState.cardMap.set(rec.flippedCard.code, { 
//                 pile: 'tableau' + from.col, 
//                 faceUp: false 
//             });
//         }

//         return true;
//     }

//     else if (to.type === 'tableau') {
//         const destCol = to.col;
//         const n = moved.length;
//         const destSize = this.gameState.tableau[destCol].size();
//         const startIndex = Math.max(0, destSize - n);

//         const removedList = this.gameState.tableau[destCol].removeSublist(startIndex);
//         const removedArr = removedList ? removedList.toArray() : [];

//         if (from.area === 'waste') {
//             for (const c of removedArr) {
//                 c.faceUp = true;
//                 this.gameState.waste.push(c);
//                 this.gameState.cardMap.set(c.code, { pile: 'waste', faceUp: true });
//             }
//         } else if (from.area === 'tableau') {
//             const srcCol = from.col;
//             this.gameState.tableau[srcCol].appendList(removedList);
//             for (const c of removedArr) {
//                 this.gameState.cardMap.set(c.code, { pile: 'tableau' + srcCol, faceUp: true });
//             }
//         }

//         if (rec.flippedCard) {
//             rec.flippedCard.faceUp = false;
//             this.gameState.cardMap.set(rec.flippedCard.code, { 
//                 pile: 'tableau' + from.col, 
//                 faceUp: false 
//             });
//         }

//         return true;
//     }

//     return false;
// }

// }

// export default MoveManager;

// Move Management and Undo System

import { Card } from './deck.js';
import { Stack, Queue, LinkedList } from './dataStructures.js';

class MoveManager {
    constructor(gameState) {
        this.gameState = gameState;
        this.picked = null;
    }
    
    // Picking operations
    pickFromWaste(index) {
        const arr = this.gameState.waste.toArray();
        if (index < 0 || index >= arr.length) return false;
        if (index < arr.length - 3) return false;
        
        const card = arr[index];
        const list = new LinkedList();
        list.append(card);
        
        this.picked = { 
            area: 'waste', 
            index, 
            list, 
            cards: [card] 
        };
        return true;
    }
    
    pickFromTableau(col, idx) {
        if (col < 0 || col > 6) return false;
        
        const pile = this.gameState.tableau[col];
        const node = pile.getNode(idx);
        if (!node || !node.v.faceUp) return false;
        
        // Create sublist and restore
        const sub = pile.removeSublist(idx);
        pile.appendList(sub);
        
        const arr = sub.toArray();
        const pickList = new LinkedList();
        for (let i = 0; i < arr.length; i++) {
            pickList.append(arr[i]);
        }
        
        this.picked = { 
            area: 'tableau', 
            col, 
            index: idx, 
            list: pickList, 
            cards: arr.slice() 
        };
        return true;
    }
    
    clearPicked() {
        this.picked = null;
    }
    
    // Commit remove picked cards and check for card flip
    commitRemovePicked() {
        if (!this.picked) return null;

        let flippedCard = null;

        if (this.picked.area === 'waste') {
            const temp = new Stack();

            // Pop until we find the picked card
            while (!this.gameState.waste.isEmpty()) {
                const top = this.gameState.waste.pop();
                if (top === this.picked.cards[0]) {
                    break;
                }
                temp.push(top);
            }

            while (!temp.isEmpty()) {
                this.gameState.waste.push(temp.pop());
            }
        } 
        else if (this.picked.area === 'tableau') {
            const col = this.picked.col;
            this.gameState.tableau[col].removeSublist(this.picked.index);
            
            // Check if there's a card below that needs to be flipped
            const remainingCards = this.gameState.tableau[col].toArray();
            if (remainingCards.length > 0) {
                const topCard = remainingCards[remainingCards.length - 1];
                if (!topCard.faceUp) {
                    topCard.faceUp = true;
                    this.gameState.cardMap.set(topCard.code, { 
                        pile: 'tableau' + col, 
                        faceUp: true 
                    });
                    flippedCard = topCard;
                }
            }
        }

        return flippedCard;
    }

    // Place operations
    placeOnFoundation(suit) {
        if (!this.picked || this.picked.cards.length !== 1) return false;
        
        const card = this.picked.cards[0];
        if (!this.gameState.canPlaceOnFoundation(card, suit)) return false;
        
        const fstack = this.gameState.foundations.get(suit);
        
        // Commit removal and capture flipped card
        const flippedCard = this.commitRemovePicked();
        
        // Record history with flipped card info
        this.gameState.history.add({
            type: 'move',
            from: { ...this.picked },
            to: { type: 'foundation', suit },
            moved: this.picked.cards.map(c => new Card(c.suit, c.rank, c.faceUp)),
            flippedCard: flippedCard
        });
        
        card.faceUp = true;
        fstack.push(card);
        this.gameState.cardMap.set(card.code, { 
            pile: 'foundation' + suit, 
            faceUp: true 
        });
        
        this.picked = null;
        this.gameState.moves++;
        return true;
    }
    
    placeOnTableau(destCol) {
        if (!this.picked) return false;
        
        const arr = this.gameState.tableau[destCol].toArray();
        const destTop = arr.length ? arr[arr.length - 1] : null;
        
        if (!this.gameState.canPlaceOnTableau(this.picked.cards[0], destTop)) {
            return false;
        }
        
        // Commit removal and capture flipped card
        const flippedCard = this.commitRemovePicked();
        
        // Record history with flipped card info
        const movedCopy = this.picked.cards.map(c => 
            new Card(c.suit, c.rank, c.faceUp)
        );
        this.gameState.history.add({
            type: 'move',
            from: { ...this.picked },
            to: { type: 'tableau', col: destCol },
            moved: movedCopy,
            flippedCard: flippedCard
        });
        
        this.gameState.tableau[destCol].appendList(this.picked.list);
        
        let arrMoved = this.gameState.tableau[destCol].toArray();
        for (let i = arrMoved.length - this.picked.cards.length; i < arrMoved.length; i++) {
            arrMoved[i].faceUp = true;
            this.gameState.cardMap.set(arrMoved[i].code, { 
                pile: 'tableau' + destCol, 
                faceUp: true 
            });
        }
        
        this.picked = null;
        this.gameState.moves++;
        return true;
    }
    
    // Auto-move to foundation
    autoMoveToFoundation(area, dataset) {
        let card = null, srcInfo = null;
        
        if (area === 'waste' && !this.gameState.waste.isEmpty()) {
            const idx = parseInt(dataset.index, 10);
            const arr = this.gameState.waste.toArray();
            if (idx !== arr.length - 1) return false;
            card = arr[idx];
            srcInfo = { area: 'waste', index: idx };
        } else if (area === 'tableau') {
            const col = parseInt(dataset.col, 10);
            const idx = parseInt(dataset.index, 10);
            const arr = this.gameState.tableau[col].toArray();
            if (idx !== arr.length - 1) return false;
            card = arr[idx];
            srcInfo = { area: 'tableau', col, index: idx };
        }
        
        if (!card) return false;
        
        for (const s of ['♠', '♥', '♦', '♣']) {
            if (this.gameState.canPlaceOnFoundation(card, s)) {
                this.picked = { 
                    ...srcInfo, 
                    list: null, 
                    cards: [card] 
                };
                return this.placeOnFoundation(s);
            }
        }
        
        return false;
    }
    
    // Undo System 
    undo() {
        if (this.gameState.history.size() === 0) return false;

        const rec = this.gameState.history.popBack();
        if (!rec) return false;

        switch (rec.type) {
            case 'draw': return this.undoDraw(rec);
            case 'recycle': return this.undoRecycle(rec);
            case 'move': return this.undoMove(rec);
            default: return false;
        }
    }

    undoDraw(rec) {
        const n = rec.drawnCount;
        const removed = [];

        // Remove drawn cards from waste
        for (let i = 0; i < n; i++) {
            const c = this.gameState.waste.pop();
            if (!c) break;
            removed.push(c);
        }

        // Rebuild stock: put removed cards back at front in original order
        const remaining = this.gameState.stock.toArray();
        const newQ = new Queue();

        for (let i = removed.length - 1; i >= 0; i--) {
            const c = removed[i];
            c.faceUp = false;
            newQ.enqueue(c);
            this.gameState.cardMap.set(c.code, { pile: 'stock', faceUp: false });
        }

        for (const c of remaining) {
            newQ.enqueue(c);
        }

        this.gameState.stock = newQ;
        return true;
    }

    undoRecycle(rec) {
        const cards = rec.cards;
        if (!cards || cards.length === 0) return false;

        for (let i = 0; i < cards.length; i++) {
            this.gameState.stock.dequeue();
        }

        for (const c of cards) {
            c.faceUp = true;
            this.gameState.waste.push(c);
            this.gameState.cardMap.set(c.code, { pile: 'waste', faceUp: true });
        }

        return true;
    }

    undoMove(rec) {
        const moved = rec.moved;
        const from = rec.from;
        const to = rec.to;

        // Undo move from tableau/waste to foundation
        if (to.type === 'foundation') {
            const suit = to.suit;
            const foundation = this.gameState.foundations.get(suit);
            const returned = [];

            // Remove cards that were placed on foundation
            for (let i = 0; i < moved.length; i++) {
                const c = foundation.pop();
                if (!c) break;
                returned.unshift(c);
            }

            // Restore to original pile
            if (from.area === 'waste') {
                for (const c of returned) {
                    c.faceUp = true;
                    this.gameState.waste.push(c);
                    this.gameState.cardMap.set(c.code, { pile: 'waste', faceUp: true });
                }
            } else if (from.area === 'tableau') {
                const col = from.col;
                for (const c of returned) {
                    this.gameState.tableau[col].append(c);
                    c.faceUp = true;
                    this.gameState.cardMap.set(c.code, { pile: 'tableau' + col, faceUp: true });
                }
            }

            // If move flipped a card, flip it back to face down
            if (rec.flippedCard && from.area === 'tableau') {
                rec.flippedCard.faceUp = false;
                this.gameState.cardMap.set(rec.flippedCard.code, { 
                    pile: 'tableau' + from.col, 
                    faceUp: false 
                });
            }

            return true;
        }

        else if (to.type === 'tableau') {
            const destCol = to.col;
            const n = moved.length;
            const destSize = this.gameState.tableau[destCol].size();
            const startIndex = Math.max(0, destSize - n);

            const removedList = this.gameState.tableau[destCol].removeSublist(startIndex);
            const removedArr = removedList ? removedList.toArray() : [];

            if (from.area === 'waste') {
                for (const c of removedArr) {
                    c.faceUp = true;
                    this.gameState.waste.push(c);
                    this.gameState.cardMap.set(c.code, { pile: 'waste', faceUp: true });
                }
            } else if (from.area === 'tableau') {
                const srcCol = from.col;
                this.gameState.tableau[srcCol].appendList(removedList);
                for (const c of removedArr) {
                    this.gameState.cardMap.set(c.code, { pile: 'tableau' + srcCol, faceUp: true });
                }
            }

            // If move flipped a card, flip it back to face down
            if (rec.flippedCard && from.area === 'tableau') {
                rec.flippedCard.faceUp = false;
                this.gameState.cardMap.set(rec.flippedCard.code, { 
                    pile: 'tableau' + from.col, 
                    faceUp: false 
                });
            }

            return true;
        }

        return false;
    }
}

export default MoveManager;