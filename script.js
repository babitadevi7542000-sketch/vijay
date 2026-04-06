// script.js
// Classes
class Call {
    constructor(name, phone, issue, priority) {
        this.id = 'C-' + Math.floor(1000 + Math.random() * 9000);
        this.name = name;
        this.phone = phone;
        this.issue = issue;
        this.priority = priority;
        this.timestamp = new Date();
        this.handleTime = null;
        this.duration = null;
    }
}

class Node {
    constructor(call) {
        this.call = call;
        this.next = null;
    }
}

// Queue implementation using Linked List (Priority Queue)
class PriorityQueue {
    constructor() {
        this.head = null;
        this.tail = null;
        this.size = 0;
    }

    enqueue(call) {
        const newNode = new Node(call);
        if (!this.head) {
            this.head = newNode;
            this.tail = newNode;
        } else {
            // Priority Logic: VIP calls jump ahead of Normal calls.
            if (call.priority === 'VIP') {
                if (this.head.call.priority === 'Normal') {
                    newNode.next = this.head;
                    this.head = newNode;
                } else {
                    let current = this.head;
                    // Skip over existing VIP calls to preserve FIFO within VIPs
                    while (current.next && current.next.call.priority === 'VIP') {
                        current = current.next;
                    }
                    newNode.next = current.next;
                    current.next = newNode;
                    if (!newNode.next) {
                        this.tail = newNode;
                    }
                }
            } else {
                // Normal calls simply go to the end
                this.tail.next = newNode;
                this.tail = newNode;
            }
        }
        this.size++;
    }

    dequeue() {
        if (!this.head) return null;
        const call = this.head.call;
        this.head = this.head.next;
        if (!this.head) this.tail = null;
        this.size--;
        return call;
    }

    peek() {
        return this.head ? this.head.call : null;
    }

    toArray() {
        const arr = [];
        let current = this.head;
        while (current) {
            arr.push(current.call);
            current = current.next;
        }
        return arr;
    }
}

class Agent {
    constructor(id, name) {
        this.id = id;
        this.name = name;
        this.isBusy = false;
        this.currentCall = null;
    }
}

// Global State
const callQueue = new PriorityQueue();
const agents = [
    new Agent(1, 'Agent Alice'),
    new Agent(2, 'Agent Bob'),
    new Agent(3, 'Agent Charlie'),
    new Agent(4, 'Agent Diana'),
    new Agent(5, 'Agent Ethan'),
    new Agent(6, 'Agent Fiona')
];
const history = [];
let totalCallsCount = 0;

// UI Elements
const queueListEl = document.getElementById('queue-list');
const peekContainerEl = document.getElementById('peek-container');
const agentsListEl = document.getElementById('agents-list');
const historyListEl = document.getElementById('history-list');
const totalStatEl = document.getElementById('stat-total');
const pendingStatEl = document.getElementById('stat-pending');
const completedStatEl = document.getElementById('stat-completed');
const callForm = document.getElementById('call-form');

// Initialization
function init() {
    renderAgents();
    renderQueue();
    updateStats();
    
    callForm.addEventListener('submit', (e) => {
        e.preventDefault();
        handleAddCall();
    });
}

function handleAddCall() {
    const name = document.getElementById('caller-name').value;
    const phone = document.getElementById('caller-phone').value;
    const issue = document.getElementById('issue-type').value;
    const priority = document.querySelector('input[name="priority"]:checked').value;
    
    const newCall = new Call(name, phone, issue, priority);
    callQueue.enqueue(newCall);
    totalCallsCount++;
    
    callForm.reset();
    document.querySelector('input[name="priority"][value="Normal"]').checked = true;
    
    renderQueue();
    renderPeek();
    updateStats();
}

// Make globally accessible for inline onclick handlers
window.attendCall = function(agentId) {
    const agent = agents.find(a => a.id === agentId);
    if (!agent || agent.isBusy) return;
    
    const call = callQueue.dequeue();
    if (!call) {
        alert("Queue is empty.");
        return;
    }
    
    agent.isBusy = true;
    agent.currentCall = call;
    call.handleTime = new Date();
    
    renderQueue();
    renderPeek();
    updateStats();
    renderAgents();
    
    // Simulate realistic call duration (15-30 seconds)
    const callDuration = Math.floor(Math.random() * 15000) + 15000;
    
    setTimeout(() => {
        completeCall(agentId);
    }, callDuration);
};

function completeCall(agentId) {
    const agent = agents.find(a => a.id === agentId);
    if (!agent || !agent.currentCall) return;
    
    const call = agent.currentCall;
    call.duration = Math.round((new Date() - call.handleTime) / 1000); // sec
    
    // Move to history log
    history.unshift(call);
    
    // Free agent for the next call
    agent.isBusy = false;
    agent.currentCall = null;
    
    renderAgents();
    renderHistory();
    updateStats();
}

// Rendering Functions
function renderQueue() {
    const calls = callQueue.toArray();
    queueListEl.innerHTML = '';
    
    if (calls.length === 0) {
        queueListEl.innerHTML = '<div class="empty-state">Queue is currently empty.</div>';
        return;
    }
    
    calls.forEach((call, index) => {
        const item = document.createElement('div');
        item.className = 'queue-card animate-in';
        item.style.animationDelay = `${index * 0.05}s`;
        if (call.priority === 'VIP') {
            item.classList.add('vip');
        }
        
        item.innerHTML = `
            <div class="card-header">
                <span class="call-id">${call.id}</span>
                <span class="badge ${call.priority.toLowerCase()}">${call.priority}</span>
            </div>
            <div class="card-body">
                <h4>${call.name}</h4>
                <p class="meta">${call.phone} • ${call.issue}</p>
                <p class="time">Wait: <span class="wait-timer" data-timestamp="${call.timestamp.getTime()}">0s</span></p>
            </div>
        `;
        queueListEl.appendChild(item);
    });
}

function renderPeek() {
    const call = callQueue.peek();
    if (!call) {
        peekContainerEl.innerHTML = '<div class="empty-state">No calls in queue</div>';
        peekContainerEl.className = 'empty-state';
        return;
    }
    
    peekContainerEl.className = 'peek-card';
    if (call.priority === 'VIP') {
        peekContainerEl.classList.add('vip-peek');
    } else {
        peekContainerEl.classList.remove('vip-peek');
    }
    
    peekContainerEl.innerHTML = `
        <div class="peek-header">
            <strong>${call.id}</strong>
            <span class="badge ${call.priority.toLowerCase()}">${call.priority}</span>
        </div>
        <div>
            <strong>${call.name}</strong><br>
            Issue: ${call.issue}
        </div>
    `;
}

function renderAgents() {
    agentsListEl.innerHTML = '';
    
    agents.forEach(agent => {
        const card = document.createElement('div');
        card.className = `agent-card ${agent.isBusy ? 'busy' : 'idle'}`;
        
        let actionBtn = '';
        let statusText = '';
        
        if (agent.isBusy) {
            statusText = `<p class="status busy-status">On call with<br><b>${agent.currentCall.name}</b></p>`;
            actionBtn = `<button class="primary-btn disabled" disabled>Busy</button>`;
        } else {
            statusText = `<p class="status idle-status">Available</p>`;
            actionBtn = `<button class="primary-btn attend-btn" onclick="attendCall(${agent.id})">Attend Call</button>`;
        }
        
        card.innerHTML = `
            <div class="agent-avatar">A${agent.id}</div>
            <div class="agent-info">
                <h4>${agent.name}</h4>
                ${statusText}
            </div>
            <div class="agent-action">
                ${actionBtn}
            </div>
        `;
        agentsListEl.appendChild(card);
    });
}

function renderHistory() {
    historyListEl.innerHTML = '';
    
    if (history.length === 0) {
        historyListEl.innerHTML = '<li class="empty-state">No completed calls yet.</li>';
        return;
    }
    
    history.forEach(call => {
        const li = document.createElement('li');
        li.className = 'history-item';
        
        const timeStr = call.handleTime.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        
        li.innerHTML = `
            <div class="hist-id">[${timeStr}]<br>${call.id}</div>
            <div class="hist-details"><strong>${call.name}</strong><br>${call.issue}</div>
            <div class="hist-duration">${call.duration}s</div>
        `;
        historyListEl.appendChild(li);
    });
}

function updateStats() {
    totalStatEl.textContent = totalCallsCount;
    pendingStatEl.textContent = callQueue.size;
    completedStatEl.textContent = history.length;
}

// Live wait time updater
setInterval(() => {
    const timers = document.querySelectorAll('.wait-timer');
    const now = new Date().getTime();
    timers.forEach(timer => {
        const timestamp = parseInt(timer.getAttribute('data-timestamp'));
        if (timestamp) {
            const diff = Math.floor((now - timestamp) / 1000);
            timer.textContent = diff + 's';
        }
    });
}, 1000);

// Initialize on load
document.addEventListener('DOMContentLoaded', init);
