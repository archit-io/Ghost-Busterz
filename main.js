/**
 * Ghost Buster Game
 * A simple ghost-busting game with timer and score tracking
 */

// ============================================================================
// CONSTANTS
// ============================================================================

const GAME_CONFIG = {
  AUDIO_VOLUME: 0.2,
  GHOST_BUST_DELAY_MS: 3000,
  TIMER_INTERVAL_MS: 1000,
  TOTAL_GHOSTS: 10,
  BUSTED_IMAGE_PATH: './public/images/busted.png'
};

const SELECTORS = {
  PLAY_BUTTON: '.play',
  AUDIO: 'audio',
  TIMER: '.timer',
  SCORE: '.score',
  GHOSTS: 'img',
  BUSTED_GHOST: 'img.busted',
  GAME_OVER: '.gameOver'
};

// ============================================================================
// STATE MANAGEMENT
// ============================================================================

/**
 * Game state manager
 */
class GameState {
  constructor() {
    this.score = 0;
    this.timerSeconds = 0;
    this.timerMinutes = 0;
    this.timerIntervalId = null;
    this.ghostEventHandlers = new Map();
  }

  /**
   * Increment the player's score
   */
  incrementScore() {
    this.score++;
  }

  /**
   * Get current score
   * @returns {number}
   */
  getScore() {
    return this.score;
  }

  /**
   * Increment timer by one second
   */
  incrementTimer() {
    this.timerSeconds++;
    if (this.timerSeconds >= 60) {
      this.timerSeconds = 0;
      this.timerMinutes++;
    }
  }

  /**
   * Get formatted time string
   * @returns {string}
   */
  getFormattedTime() {
    return `Time: ${this.timerMinutes} min : ${this.timerSeconds} sec`;
  }

  /**
   * Start the game timer
   * @param {Function} onTick - Callback function called every second
   */
  startTimer(onTick) {
    this.timerIntervalId = setInterval(() => {
      this.incrementTimer();
      onTick();
    }, GAME_CONFIG.TIMER_INTERVAL_MS);
  }

  /**
   * Stop the game timer
   */
  stopTimer() {
    if (this.timerIntervalId) {
      clearInterval(this.timerIntervalId);
      this.timerIntervalId = null;
    }
  }

  /**
   * Store ghost event handler for cleanup
   * @param {HTMLElement} ghost
   * @param {Function} handler
   */
  registerGhostHandler(ghost, handler) {
    this.ghostEventHandlers.set(ghost, handler);
  }

  /**
   * Clean up event handlers
   */
  cleanup() {
    this.stopTimer();
    this.ghostEventHandlers.clear();
  }
}

// ============================================================================
// DOM UTILITIES
// ============================================================================

/**
 * Centralized DOM element cache
 */
class DOMElements {
  constructor() {
    this.playButton = document.querySelector(SELECTORS.PLAY_BUTTON);
    this.audio = document.querySelector(SELECTORS.AUDIO);
    this.timer = document.querySelector(SELECTORS.TIMER);
    this.score = document.querySelector(SELECTORS.SCORE);
    this.gameOver = document.querySelector(SELECTORS.GAME_OVER);
    this.ghosts = document.querySelectorAll(SELECTORS.GHOSTS);
    this.bustedGhost = document.querySelector(SELECTORS.BUSTED_GHOST);
  }

  /**
   * Show or hide an element
   * @param {HTMLElement} element
   * @param {boolean} visible
   */
  static toggleVisibility(element, visible) {
    if (!element) return;
    element.style.display = visible ? 'inline-block' : 'none';
  }

  /**
   * Show or hide ghost with specific display value
   * @param {HTMLElement} ghost
   * @param {boolean} visible
   */
  static toggleGhostVisibility(ghost, visible) {
    if (!ghost) return;
    ghost.style.display = visible ? 'initial' : 'none';
  }
}

// ============================================================================
// GAME LOGIC
// ============================================================================

/**
 * Main game controller
 */
class GhostBusterGame {
  constructor() {
    this.state = new GameState();
    this.dom = new DOMElements();
    this.initialize();
  }

  /**
   * Initialize game event listeners
   */
  initialize() {
    if (this.dom.playButton) {
      this.dom.playButton.addEventListener('click', () => this.startGame());
    }
  }

  /**
   * Start the game
   */
  startGame() {
    this.hidePlayButton();
    this.startBackgroundMusic();
    this.showGameUI();
    this.initializeGhosts();
    this.startGameTimer();
  }

  /**
   * Hide the play button
   */
  hidePlayButton() {
    DOMElements.toggleVisibility(this.dom.playButton, false);
  }

  /**
   * Start background music
   */
  startBackgroundMusic() {
    if (this.dom.audio) {
      this.dom.audio.volume = GAME_CONFIG.AUDIO_VOLUME;
      this.dom.audio.play();
    }
  }

  /**
   * Show game UI elements (timer and score)
   */
  showGameUI() {
    DOMElements.toggleVisibility(this.dom.timer, true);
    DOMElements.toggleVisibility(this.dom.score, true);
  }

  /**
   * Initialize ghosts (display and event handlers)
   */
  initializeGhosts() {
    this.dom.ghosts.forEach((ghost) => {
      DOMElements.toggleGhostVisibility(ghost, true);
    });

    // Hide the busted ghost template
    if (this.dom.bustedGhost) {
      DOMElements.toggleGhostVisibility(this.dom.bustedGhost, false);
    }

    // Attach click handlers
    this.dom.ghosts.forEach((ghost) => {
      const handler = (event) => this.handleGhostClick(event);
      ghost.addEventListener('click', handler);
      this.state.registerGhostHandler(ghost, handler);
    });
  }

  /**
   * Start the game timer
   */
  startGameTimer() {
    this.state.startTimer(() => this.updateTimerDisplay());
  }

  /**
   * Update timer display
   */
  updateTimerDisplay() {
    if (this.dom.timer) {
      this.dom.timer.innerHTML = this.state.getFormattedTime();
    }
  }

  /**
   * Handle ghost click event
   * @param {Event} event
   */
  handleGhostClick(event) {
    const ghost = event.target;
    
    // Remove event listener to prevent multiple clicks
    const handler = this.state.ghostEventHandlers.get(ghost);
    if (handler) {
      ghost.removeEventListener('click', handler);
    }
    
    // Update score
    this.state.incrementScore();
    this.updateScoreDisplay();
    
    // Show busted ghost
    this.bustGhost(ghost);
    
    // Check win condition
    this.checkWinCondition();
  }

  /**
   * Update score display
   */
  updateScoreDisplay() {
    if (this.dom.score) {
      this.dom.score.innerHTML = this.state.getScore();
    }
  }

  /**
   * Display busted ghost animation
   * @param {HTMLElement} ghost
   */
  bustGhost(ghost) {
    ghost.setAttribute('src', GAME_CONFIG.BUSTED_IMAGE_PATH);
    ghost.style.webkitAnimationPlayState = 'paused';
    
    setTimeout(() => {
      DOMElements.toggleGhostVisibility(ghost, false);
    }, GAME_CONFIG.GHOST_BUST_DELAY_MS);
  }

  /**
   * Check if player has won the game
   */
  checkWinCondition() {
    if (this.state.getScore() === GAME_CONFIG.TOTAL_GHOSTS) {
      this.endGame();
    }
  }

  /**
   * End the game and show victory message
   */
  endGame() {
    // Stop timer
    this.state.stopTimer();
    
    // Hide game UI
    DOMElements.toggleVisibility(this.dom.timer, false);
    DOMElements.toggleVisibility(this.dom.score, false);
    
    // Show game over message
    DOMElements.toggleVisibility(this.dom.gameOver, true);
    if (this.dom.gameOver) {
      this.dom.gameOver.innerHTML = 
        `Congrats!!! You killed all the ${GAME_CONFIG.TOTAL_GHOSTS} ghosts in ${this.state.timerMinutes} min and ${this.state.timerSeconds} sec`;
    }
  }
}

// ============================================================================
// INITIALIZATION
// ============================================================================

// Initialize game when DOM is ready
const game = new GhostBusterGame();