// UI Rendering

class Renderer {
    constructor(elements, gameState) {
        this.elements = elements;
        this.gameState = gameState;
    }
    
    clearNode(node) {
        while (node.firstChild) {
            node.removeChild(node.firstChild);
        }
    }
    
    makeCardElement(card, meta = {}) {
        const div = document.createElement('div');
        div.className = 'card fade-in' + (meta.small ? ' small' : '');
        
        if (!card.faceUp) {
            div.classList.add('back');
            div.textContent = '';
            return div;
        }
        
        if (card.isRed()) div.classList.add('red');
        
        const top = document.createElement('div');
        top.className = 'corner';
        top.textContent = card.code;
        
        const mid = document.createElement('div');
        mid.className = 'suit';
        mid.textContent = card.suit;
        
        const bot = document.createElement('div');
        bot.className = 'corner';
        bot.textContent = card.code;
        bot.style.alignSelf = 'flex-end';
        
        div.appendChild(top);
        div.appendChild(mid);
        div.appendChild(bot);
        
        return div;
    }
    
    renderStock() {
        this.clearNode(this.elements.stockSlot);
        
        if (this.gameState.stock.isEmpty()) {
            const slot = document.createElement('div');
            slot.className = 'slot';
            this.elements.stockSlot.appendChild(slot);
        } else {
            const back = document.createElement('div');
            back.className = 'card back fade-in';
            back.title = `${this.gameState.stock.size()} cards in stock`;
            this.elements.stockSlot.appendChild(back);
        }
    }
    
    renderWaste() {
        this.clearNode(this.elements.wasteSlot);
        
        const arr = this.gameState.waste.toArray();
        if (arr.length === 0) return;
        
        const start = Math.max(0, arr.length - 3);
        for (let i = start; i < arr.length; i++) {
            const c = arr[i];
            const el = this.makeCardElement(c, { small: true });
            el.dataset.area = 'waste';
            el.dataset.index = i;
            el.style.left = ((i - start) * 44) + 'px';
            el.style.zIndex = 200 + i;
            el.style.position = 'absolute';
            this.elements.wasteSlot.appendChild(el);
        }
    }
    
    renderFoundations() {
        const fEls = this.elements.foundationsEl.querySelectorAll('.foundation');
        
        fEls.forEach(el => {
            const suit = el.dataset.suit;
            this.clearNode(el);
            
            const slot = document.createElement('div');
            slot.className = 'slot';
            el.appendChild(slot);
            
            const st = this.gameState.foundations.get(suit);
            if (st.size() > 0) {
                const top = st.peek();
                const c = this.makeCardElement(top);
                c.dataset.area = 'foundation';
                c.dataset.suit = suit;
                c.style.position = 'absolute';
                c.style.left = '0';
                c.style.top = '0';
                el.appendChild(c);
            } else {
                const label = document.createElement('div');
                label.style.position = 'absolute';
                label.style.bottom = '6px';
                label.style.left = '8px';
                label.style.color = 'rgba(255,255,255,0.75)';
                label.textContent = suit;
                el.appendChild(label);
            }
        });
    }
    
    renderTableau() {
        this.clearNode(this.elements.tableauEl);
        
        for (let c = 0; c < 7; c++) {
            const colEl = document.createElement('div');
            colEl.className = 'column';
            colEl.dataset.col = c;
            
            const slot = document.createElement('div');
            slot.className = 'slot';
            slot.style.position = 'absolute';
            slot.style.top = '0';
            slot.style.left = '0';
            colEl.appendChild(slot);
            
            const arr = this.gameState.tableau[c].toArray();
            for (let i = 0; i < arr.length; i++) {
                const card = arr[i];
                const el = this.makeCardElement(card);
                el.dataset.area = 'tableau';
                el.dataset.col = c;
                el.dataset.index = i;
                el.setAttribute('data-pos', i);
                el.style.zIndex = 50 + i;
                el.style.top = `${i * 26}px`;
                colEl.appendChild(el);
            }
            
            this.elements.tableauEl.appendChild(colEl);
        }
    }
    
    renderStats() {
        this.elements.movesEl.textContent = `Moves: ${this.gameState.moves}`;
    }
    
    renderAll() {
        this.renderStock();
        this.renderWaste();
        this.renderFoundations();
        this.renderTableau();
        this.renderStats();
    }
    
    // Highlighting
    highlightPicked(picked) {
        document.querySelectorAll('.card.selected').forEach(n => 
            n.classList.remove('selected')
        );
        document.querySelectorAll('.slot.valid').forEach(n => 
            n.classList.remove('valid')
        );
        
        if (!picked) return;
        
        if (picked.area === 'waste') {
            const el = this.elements.wasteSlot.querySelector(
                `.card[data-index="${picked.index}"]`
            );
            if (el) el.classList.add('selected');
        } else if (picked.area === 'tableau') {
            const srcCol = document.querySelector(
                `.column[data-col="${picked.col}"]`
            );
            if (srcCol) {
                Array.from(srcCol.querySelectorAll('.card')).forEach(cardEl => {
                    const idx = parseInt(cardEl.dataset.index, 10);
                    if (idx >= picked.index) {
                        cardEl.classList.add('selected');
                    }
                });
            }
        }
    }
    
    markValidTargets(picked) {
        if (!picked) return;
        
        document.querySelectorAll('.slot.valid').forEach(n => 
            n.classList.remove('valid')
        );
        
        // Mark foundation targets for single cards
        if (picked.cards.length === 1) {
            const card = picked.cards[0];
            document.querySelectorAll('.foundation').forEach(el => {
                const suit = el.dataset.suit;
                if (this.gameState.canPlaceOnFoundation(card, suit)) {
                    const slot = el.querySelector('.slot');
                    if (slot) slot.classList.add('valid');
                }
            });
        }
        
        // Mark tableau targets
        document.querySelectorAll('.column').forEach(el => {
            const col = parseInt(el.dataset.col, 10);
            const arr = this.gameState.tableau[col].toArray();
            const destTop = arr.length ? arr[arr.length - 1] : null;
            
            if (this.gameState.canPlaceOnTableau(picked.cards[0], destTop)) {
                el.querySelector('.slot').classList.add('valid');
            }
        });
    }
    
    formatTime(seconds) {
        const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
        const ss = String(seconds % 60).padStart(2, '0');
        return `${mm}:${ss}`;
    }
    
    updateTimer(seconds) {
        this.elements.timerEl.textContent = `Time: ${this.formatTime(seconds)}`;
    }
}

export default Renderer;