// Custom Data Structures for Klondike Solitaire

// ArrayList - Dynamic array implementation
class ArrayList {
    constructor() { 
        this._len = 0; 
        this._items = {}; 
    }
    
    add(x) { 
        this._items[this._len++] = x; 
    }
    
    get(i) { 
        return (i >= 0 && i < this._len) ? this._items[i] : null; 
    }
    
    set(i, v) { 
        if (i >= 0 && i < this._len) this._items[i] = v; 
    }
    
    removeAt(i) { 
        if (i < 0 || i >= this._len) return null; 
        const val = this._items[i]; 
        for (let k = i; k < this._len - 1; k++) 
            this._items[k] = this._items[k + 1]; 
        delete this._items[this._len - 1]; 
        this._len--; 
        return val; 
    }
    
    size() { 
        return this._len; 
    }
    
    swap(i, j) { 
        const a = this.get(i), b = this.get(j); 
        if (a === null || b === null) return; 
        this._items[i] = b; 
        this._items[j] = a; 
    }
    
    clear() { 
        this._items = {}; 
        this._len = 0; 
    }
    
    toArray() { 
        const out = []; 
        for (let i = 0; i < this._len; i++) 
            out.push(this._items[i]); 
        return out; 
    }
    
    popBack() { 
        if (this._len === 0) return null; 
        const v = this._items[this._len - 1]; 
        delete this._items[this._len - 1]; 
        this._len--; 
        return v; 
    }
    
    pushBack(v) { 
        this.add(v); 
    }
    
    unshiftFront(v) { 
        for (let k = this._len; k > 0; k--) 
            this._items[k] = this._items[k - 1]; 
        this._items[0] = v; 
        this._len++; 
    }
}

// Stack - LIFO data structure
class StackNode { 
    constructor(val) { 
        this.val = val; 
        this.next = null; 
    } 
}

class Stack {
    constructor() { 
        this.top = null; 
        this._size = 0; 
    }
    
    push(v) { 
        const n = new StackNode(v); 
        n.next = this.top; 
        this.top = n; 
        this._size++; 
    }
    
    pop() { 
        if (!this.top) return null; 
        const v = this.top.val; 
        this.top = this.top.next; 
        this._size--; 
        return v; 
    }
    
    peek() { 
        return this.top ? this.top.val : null; 
    }
    
    isEmpty() { 
        return this.top === null; 
    }
    
    size() { 
        return this._size; 
    }
    
    toArray() { 
        const tmp = []; 
        let cur = this.top; 
        while (cur) { 
            tmp.push(cur.val); 
            cur = cur.next; 
        } 
        return tmp.reverse(); 
    }
    
    clear() { 
        this.top = null; 
        this._size = 0; 
    }
}

// Queue - FIFO data structure
class QueueNode { 
    constructor(val) { 
        this.val = val; 
        this.next = null; 
    } 
}

class Queue {
    constructor() { 
        this.front = null; 
        this.rear = null; 
        this._size = 0; 
    }
    
    enqueue(v) { 
        const n = new QueueNode(v); 
        if (!this.front) { 
            this.front = this.rear = n; 
        } else { 
            this.rear.next = n; 
            this.rear = n; 
        } 
        this._size++; 
    }
    
    dequeue() { 
        if (!this.front) return null; 
        const v = this.front.val; 
        this.front = this.front.next; 
        if (!this.front) this.rear = null; 
        this._size--; 
        return v; 
    }
    
    peekFront() { 
        return this.front ? this.front.val : null; 
    }
    
    isEmpty() { 
        return this.front === null; 
    }
    
    size() { 
        return this._size; 
    }
    
    toArray() { 
        const out = []; 
        let cur = this.front; 
        while (cur) { 
            out.push(cur.val); 
            cur = cur.next; 
        } 
        return out; 
    }
    
    clear() { 
        this.front = this.rear = null; 
        this._size = 0; 
    }
}

// LinkedList - Singly linked list
class LLNode { 
    constructor(v) { 
        this.v = v; 
        this.next = null; 
    } 
}

class LinkedList {
    constructor() { 
        this.head = null; 
        this.tail = null; 
        this._size = 0; 
    }
    
    append(v) { 
        const n = new LLNode(v); 
        if (!this.head) {
            this.head = this.tail = n; 
        } else { 
            this.tail.next = n; 
            this.tail = n; 
        } 
        this._size++; 
    }
    
    size() { 
        return this._size; 
    }
    
    getNode(index) { 
        if (index < 0 || index >= this._size) return null; 
        let cur = this.head, i = 0; 
        while (i < index) { 
            cur = cur.next; 
            i++; 
        } 
        return cur; 
    }
    
    get(index) { 
        const n = this.getNode(index); 
        return n ? n.v : null; 
    }
    
    removeSublist(index) {
        if (index < 0 || index >= this._size) return null;
        const out = new LinkedList();
        
        if (index === 0) {
            let cur = this.head;
            while (cur) { 
                out.append(cur.v); 
                cur = cur.next; 
            }
            this.head = this.tail = null; 
            this._size = 0; 
            return out;
        }
        
        let prev = this.getNode(index - 1);
        if (!prev || !prev.next) return null;
        
        let cur = prev.next;
        prev.next = null; 
        this.tail = prev;
        
        let count = 0;
        while (cur) { 
            out.append(cur.v); 
            cur = cur.next; 
            count++; 
        }
        this._size -= count;
        return out;
    }
    
    appendList(list) {
        if (!list || list.size() === 0) return;
        
        if (!this.head) { 
            this.head = list.head; 
            this.tail = list.tail; 
        } else { 
            this.tail.next = list.head; 
            this.tail = list.tail; 
        }
        this._size += list.size();
    }
    
    toArray() { 
        const arr = []; 
        let cur = this.head; 
        while (cur) { 
            arr.push(cur.v); 
            cur = cur.next; 
        } 
        return arr; 
    }
    
    insertAt(index, value) {
        if (index < 0 || index > this._size) return;
        
        const n = new LLNode(value);
        if (index === 0) { 
            n.next = this.head; 
            this.head = n; 
            if (!this.tail) this.tail = n; 
            this._size++; 
            return; 
        }
        
        let prev = this.getNode(index - 1);
        n.next = prev.next; 
        prev.next = n; 
        if (!n.next) this.tail = n; 
        this._size++;
    }
}

// Dictionary - Key-value map
class Dictionary { 
    constructor() { 
        this._map = {}; 
    } 
    
    set(k, v) { 
        this._map[k] = v; 
    } 
    
    get(k) { 
        return this._map[k]; 
    } 
    
    has(k) { 
        return k in this._map; 
    } 
    
    keys() { 
        return Object.keys(this._map); 
    } 
}

export { ArrayList, Stack, Queue, LinkedList, Dictionary };