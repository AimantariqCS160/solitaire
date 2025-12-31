// Card and Deck Management

const SUITS = ["♠", "♥", "♦", "♣"];
const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

class Card {
    constructor(suit, rank, faceUp = false) {
        this.suit = suit;
        this.rank = rank;
        this.faceUp = faceUp;
        this.code = RANKS[rank - 1] + suit;
    }
    
    isRed() {
        return this.suit === "♥" || this.suit === "♦";
    }
    
    toString() {
        return this.code;
    }
}

function buildDeckList(ArrayList) {
    const deck = new ArrayList();
    for (let s of SUITS) {
        for (let r = 0; r < RANKS.length; r++) {
            deck.add(new Card(s, r + 1, false));
        }
    }
    return deck;
}

function shuffleArrayList(al) {
    const n = al.size();
    for (let i = n - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        al.swap(i, j);
    }
}

export { Card, SUITS, RANKS, buildDeckList, shuffleArrayList };