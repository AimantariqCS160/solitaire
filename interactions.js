
// User Interactions and Drag & Drop

class InteractionManager {
    constructor(renderer, moveManager) {
        this.renderer = renderer;
        this.moveManager = moveManager;
        this.dragState = null;
        this.lastClickTime = 0;
        this.lastClickedCard = null;

        // Bound handlers so we can remove them if needed
        this._delegatedFoundationHandler = (e) => this._onFoundationClick(e);
        this._delegatedColumnHandler = (e) => this._onColumnClick(e);
        this._globalClickHandler = (e) => this.handleDoubleClick(e);
    }

    setupEventListeners(elements) {
        // Stock click
        elements.stockSlot.parentElement.addEventListener('click', () => {
            this.handleStockClick();
        });

        // Waste click
        elements.wasteSlot.addEventListener('click', () => {
            this.handleWasteClick();
        });

        // New game button
        elements.newBtn.addEventListener('click', () => {
            this.moveManager.gameState.newGame();
            this.renderer.renderAll();
            this.attachCardListeners();
            this._attachDelegatedHandlers();

            this.moveManager.gameState.startTimer((s) =>
                this.renderer.updateTimer(s)
            );
        });

        elements.undoBtn.addEventListener('click', () => {
            const success = this.moveManager.undo();
            if (success) {
                this.renderer.renderAll();
                // Re-attach listeners for new DOM nodes
                this.attachCardListeners();
                this._attachDelegatedHandlers();
                this.updateHighlights();
            }
        });
        document.addEventListener('click', this._globalClickHandler);

        // Attach card event listeners after first render
        this.attachCardListeners();
        this._attachDelegatedHandlers();
    }

    // Delegated handlers: attach once and they survive re-renders
    _attachDelegatedHandlers() {
        document.removeEventListener('click', this._delegatedFoundationHandler);
        document.removeEventListener('click', this._delegatedColumnHandler);
        document.addEventListener('click', this._delegatedFoundationHandler);
        document.addEventListener('click', this._delegatedColumnHandler);
    }

    _onFoundationClick(e) {
        const foundationEl = e.target.closest('.foundation');
        if (!foundationEl) return;

        e.stopPropagation();

        // If there's a picked group, try to place on the foundation
        if (this.moveManager.picked) {
            const success = this.moveManager.placeOnFoundation(foundationEl.dataset.suit);
            if (success) this.afterMove();
        }
    }

    _onColumnClick(e) {
        // If click landed inside a column (but not on a card that handles its own clicks)
        const colEl = e.target.closest('.column');
        if (!colEl) return;

        // If click was on a card element, let card handlers decide; but allow clicks on column slots
        if (e.target.closest('.card')) return;

        if (this.moveManager.picked) {
            const col = parseInt(colEl.dataset.col, 10);
            const success = this.moveManager.placeOnTableau(col);
            if (success) this.afterMove();
        }
    }

    attachCardListeners() {
        // Remove any previous handlers to avoid double-binding
        document.querySelectorAll('.card[data-area]').forEach(el => {
            el.onmousedown = null;
            el.ontouchstart = null;
        });

        // Need to be called after each render
        document.querySelectorAll('.card[data-area]').forEach(el => {
            el.addEventListener('mousedown', (e) => this.onCardMouseDown(e));
            el.addEventListener('touchstart', (e) => this.onCardTouchStart(e),
                { passive: false });
        });
    }

    handleStockClick() {
        const success = this.moveManager.gameState.drawFromStock();
        if (success) {
            this.renderer.renderAll();
            this.attachCardListeners();
            this._attachDelegatedHandlers();
        }
    }

    handleWasteClick() {
        const waste = this.moveManager.gameState.waste;
        if (!this.moveManager.picked && waste.size() > 0) {
            this.moveManager.pickFromWaste(waste.toArray().length - 1);
            this.updateHighlights();
        } else if (this.moveManager.picked) {
            this.moveManager.clearPicked();
            this.updateHighlights();
        }
    }

    handleDoubleClick(e) {
        const cardEl = e.target.closest('.card');
        if (!cardEl || !cardEl.dataset.area) return;

        const area = cardEl.dataset.area;
        const now = Date.now();
        const cardKey = `${area}-${cardEl.dataset.col || ''}-${cardEl.dataset.index || ''}`;

        if (this.lastClickedCard === cardKey && (now - this.lastClickTime) < 300) {
            const success = this.moveManager.autoMoveToFoundation(area, cardEl.dataset);
            if (success) this.afterMove();
            this.lastClickedCard = null;
            this.lastClickTime = 0;
            return;
        }

        this.lastClickedCard = cardKey;
        this.lastClickTime = now;
    }

    onCardMouseDown(e) {
        const el = e.currentTarget;
        const area = el.dataset.area;

        if (area === 'tableau') {
            const col = parseInt(el.dataset.col, 10);
            const idx = parseInt(el.dataset.index, 10);
            const success = this.moveManager.pickFromTableau(col, idx);
            if (success) {
                this.startDrag(e, this.moveManager.picked);
            }
        } else if (area === 'waste') {
            const idx = parseInt(el.dataset.index, 10);
            const arr = this.moveManager.gameState.waste.toArray();
            if (idx < arr.length - 3) return;

            const success = this.moveManager.pickFromWaste(idx);
            if (success) {
                this.startDrag(e, this.moveManager.picked);
            }
        }
    }

    onCardTouchStart(e) {
        e.preventDefault();
        const t = e.touches ? e.touches[0] : e;
        const el = document.elementFromPoint(t.clientX, t.clientY);
        if (!el) return;

        this.onCardMouseDown({
            currentTarget: el,
            preventDefault: () => { },
            pageX: t.pageX,
            pageY: t.pageY
        });
    }

    startDrag(e, pick) {
        e.preventDefault();
        this.updateHighlights();

        const clones = [];
        const arrCards = pick.cards;

        for (let i = 0; i < arrCards.length; i++) {
            const c = arrCards[i];
            const node = this.renderer.makeCardElement(c);
            node.style.position = 'absolute';
            node.style.left = (e.pageX || e.clientX) + 'px';
            node.style.top = (e.pageY || e.clientY) + 'px';
            node.style.margin = '0';
            node.style.transform = 'translate(-50%,-50%)';
            node.style.width = getComputedStyle(document.querySelector('.card')).width;
            node.style.height = getComputedStyle(document.querySelector('.card')).height;
            node.style.boxShadow = '0 12px 30px rgba(0,0,0,0.5)';
            node.style.opacity = '0.98';
            node.style.pointerEvents = 'none';
            document.body.appendChild(node);
            clones.push(node);
        }

        this.dragState = { clones };

        const onMove = (ev) => {
            const pageX = ev.pageX || (ev.touches && ev.touches[0] && ev.touches[0].pageX) || 0;
            const pageY = ev.pageY || (ev.touches && ev.touches[0] && ev.touches[0].pageY) || 0;
            for (let i = 0; i < clones.length; i++) {
                clones[i].style.left = (pageX) + 'px';
                clones[i].style.top = (pageY + i * 22) + 'px';
            }
        };

        const onUp = (ev) => {
            window.lastDropX = ev.clientX || (ev.changedTouches && ev.changedTouches[0] && ev.changedTouches[0].clientX) || 0;
            window.lastDropY = ev.clientY || (ev.changedTouches && ev.changedTouches[0] && ev.changedTouches[0].clientY) || 0;
            const target = document.elementFromPoint(window.lastDropX, window.lastDropY);
            this.handleDrop(target);
            clones.forEach(n => n.remove());
            this.dragState = null;
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('mouseup', onUp);
            document.removeEventListener('touchmove', onMove);
            document.removeEventListener('touchend', onUp);
        };

        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
        document.addEventListener('touchmove', onMove, { passive: false });
        document.addEventListener('touchend', onUp);
    }

    handleDrop(target) {
        if (!this.moveManager.picked) return;

        let el = target;
        let attempts = 0;

        while (el && attempts < 20) {
            if (el.classList && el.classList.contains('foundation')) {
                if (el.dataset.suit) {
                    const success = this.moveManager.placeOnFoundation(el.dataset.suit);
                    if (success) this.afterMove();
                    return;
                }
            }
            if (el.classList && el.classList.contains('column')) {
                const success = this.moveManager.placeOnTableau(
                    parseInt(el.dataset.col, 10)
                );
                if (success) this.afterMove();
                return;
            }
            el = el.parentElement;
            attempts++;
        }

        // Position-based fallback
        const x = window.lastDropX;
        const y = window.lastDropY;

        const foundationsEls = document.querySelectorAll('.foundation');
        for (const f of foundationsEls) {
            const rect = f.getBoundingClientRect();
            if (x >= rect.left && x <= rect.right &&
                y >= rect.top && y <= rect.bottom) {
                const success = this.moveManager.placeOnFoundation(f.dataset.suit);
                if (success) this.afterMove();
                return;
            }
        }

        const cols = document.querySelectorAll('.column');
        for (const col of cols) {
            const rect = col.getBoundingClientRect();
            if (x >= rect.left && x <= rect.right &&
                y >= rect.top && y <= rect.bottom) {
                const success = this.moveManager.placeOnTableau(
                    parseInt(col.dataset.col, 10)
                );
                if (success) this.afterMove();
                return;
            }
        }

        // Cancel pick
        this.moveManager.clearPicked();
        this.updateHighlights();
    }

    afterMove() {
        this.moveManager.gameState.flipTopCards();
        this.renderer.renderAll();
        this.attachCardListeners();
        this._attachDelegatedHandlers();

        this.updateHighlights();

        if (this.moveManager.gameState.checkWin()) {
            setTimeout(() => this.showWinScreen(), 150);
        }
    }

    updateHighlights() {
        this.renderer.highlightPicked(this.moveManager.picked);
        this.renderer.markValidTargets(this.moveManager.picked);
    }

    showWinScreen() {
        const winRoot = document.getElementById('win-root');
        winRoot.style.display = 'block';
        winRoot.innerHTML = '';

        const panel = document.createElement('div');
        panel.className = 'win-panel';
        panel.innerHTML = `
            <h2>🎉 You won!</h2>
            <p>Moves: ${this.moveManager.gameState.moves} • 
               Time: ${this.renderer.formatTime(this.moveManager.gameState.secondsElapsed)}</p>
            <button id="closeWin">Close</button>
        `;
        winRoot.appendChild(panel);

        this.createConfetti();
        this.animateWinCards();

        document.getElementById('closeWin').addEventListener('click', () => {
            winRoot.style.display = 'none';
            document.querySelectorAll('.confetti').forEach(n => n.remove());
        });
    }

    createConfetti() {
        const colors = ['#ffd700', '#ff4d4f', '#39c5bb', '#7b61ff', '#ff8c42'];

        for (let i = 0; i < 60; i++) {
            const c = document.createElement('div');
            c.className = 'confetti';
            c.style.left = Math.random() * 100 + '%';
            c.style.top = Math.random() * 20 + '%';
            c.style.background = colors[Math.floor(Math.random() * colors.length)];
            c.style.transform = `rotate(${Math.random() * 360}deg)`;
            c.style.opacity = 0.95;
            document.body.appendChild(c);
            this.animateConfetti(c);
        }
    }

    animateConfetti(el) {
        const speed = 2 + Math.random() * 4;
        let y = parseFloat(el.style.top || 0);
        let x = parseFloat(el.style.left || 0);

        const id = setInterval(() => {
            y += speed + Math.random() * 2;
            x += Math.random() * 6 - 3;
            el.style.top = y + 'px';
            el.style.left = x + 'px';
            el.style.opacity = (parseFloat(el.style.opacity) - 0.01);

            if (parseFloat(el.style.opacity) <= 0) {
                el.remove();
                clearInterval(id);
            }
        }, 20);

        setTimeout(() => {
            if (document.body.contains(el)) el.remove();
        }, 2500 + Math.random() * 1000);
    }

    animateWinCards() {
        const suits = ['♠', '♥', '♦', '♣'];
        for (const s of suits) {
            const st = this.moveManager.gameState.foundations.get(s);
            const top = st.peek();

            if (top) {
                const el = this.renderer.makeCardElement(top);
                el.style.position = 'fixed';
                el.style.left = (window.innerWidth / 2 + (Math.random() * 200 - 100)) + 'px';
                el.style.top = (window.innerHeight / 2 - 60 + (Math.random() * 80 - 40)) + 'px';
                el.style.transform = `rotate(${Math.random() * 40 - 20}deg)`;
                el.style.zIndex = 9999;
                document.body.appendChild(el);

                setTimeout(() => {
                    el.style.transition = 'transform 1.2s ease, top 1.2s ease, left 1.2s ease, opacity 1.2s ease';
                    el.style.top = (parseFloat(el.style.top) - 200 + Math.random() * 120) + 'px';
                    el.style.left = (parseFloat(el.style.left) + (Math.random() * 400 - 200)) + 'px';
                    el.style.opacity = '0';
                    setTimeout(() => el.remove(), 1400);
                }, 40);
            }
        }
    }
}

export default InteractionManager;
