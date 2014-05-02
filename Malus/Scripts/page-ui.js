page.ui = (function () {
	
	// Define global variables.
	var actionUp,
		actionDown,
		gameMode,
		gameScreens = ["load-screen", 
			"start-screen",
			"game-screen",
			"info-screen",
			"gameover-screen",
			"about-screen"];
	
	// Initialize the user input.
	function initialize(inputType) {
		debug.showCallstack("initialize");
		
		// Capture reference to elements.
		var newGame = dom.getNode("new-game"),
			continueGame = dom.getNode("continue"),
			about = dom.getNode("about"),
			returnButton = dom.getNode("return"),
			quit = dom.getNode("quit");
		
		//debug.writeLine(inputType);
		// Define the inputs for the platform.    
		if (inputType == "touch") {
			actionDown = "touchstart",
			actionUp = "touchend";
			wireUpTouch();
		}
		else {
			actionDown = "click";
			wireUpDesktop();
		}
		
		// Wire up event listeners for menu options
		newGame.addEventListener(actionDown, function (evt) {
			//debug.writeLine(evt.target.id + " pressed");
			
			gameMode = "world";
			game.stages.startGame(false);
			
		});
		
		continueGame.addEventListener(actionDown, function (evt) {
			//debug.writeLine(evt.target.id + " pressed");
			
			gameMode = "world";
			game.stages.startGame(true);
		});
		
		about.addEventListener(actionDown, function (evt) {
			//debug.writeLine(evt.target.id + " pressed");
			
			toggleDisplay("about-screen");
		});
		
		// The return button is a UI element in the "About" screen.
		returnButton.addEventListener(actionDown, function (evt) {
			//debug.writeLine(evt.target.id + " pressed");
			
			toggleDisplay("start-screen");
		})
		
		quit.addEventListener(actionDown, function (evt) {
			//debug.writeLine(evt.target.id + " pressed");
			
			game.stages.saveGame(function () {
				
				// Stop the game cycle and 
				// clear all dialog screens.
				game.play.stopClock();
				page.display.clearDialog();
				
				toggleDisplay("start-screen");
			});	
		})
		
		// Start the game menu.
		debug.writeLine("Show the game menu.");
		toggleDisplay("start-screen");
	}
	
	// Shows or hides screens in the game.
	function toggleDisplay(screenName) {
		debug.showCallstack("toggleDisplay");
		
		var gameScreen;
		
		// Hide all the screens.
		for (var i = 0; i < gameScreens.length; i++) {
			
			gameScreen = document.getElementById(gameScreens[i]);
			
			if (gameScreen.id != screenName) {
				dom.addClass(gameScreen, "hidden");
			}
			else {
				dom.removeClass(gameScreen, "hidden");
			}
		}
		
		// Display the controller if necessary.
		if ((screenName == "game-screen") ||
			(screenName == "info-screen")) {
			dom.removeClass(dom.getNode("game-controls"), "hidden");
		}
		else {
			dom.addClass(dom.getNode("game-controls"), "hidden");
		}
	}
	
	// Add event listeners and resize touch controller.
	function wireUpTouch() {
		debug.showCallstack("wireUpTouch"); 
		
		var left = dom.getNode("left"),
			right = dom.getNode("right"),
			up = dom.getNode("up"),
			down = dom.getNode("down"),
			a = dom.getNode("a"),
			b = dom.getNode("b"),
			info = dom.getNode("info");
		
		// Wire up touch screen buttons.
		left.addEventListener(actionDown, function (e) { 
			e.preventDefault();
			moveLeft();
		});
		left.addEventListener(actionUp, function (e) { 
			e.preventDefault();
			stop();
		});
		right.addEventListener(actionDown, function (e) { 
			e.preventDefault();
			moveRight();
		});
		right.addEventListener(actionUp, function (e) { 
			e.preventDefault();
			stop()
		});
		up.addEventListener(actionDown , function (e) { 
			e.preventDefault();
			moveUp()
		});
		up.addEventListener(actionUp , function (e) { 
			e.preventDefault();
			stop()
		});
		down.addEventListener(actionDown , function (e) { 
			e.preventDefault();
			moveDown()
		});
		down.addEventListener(actionUp, function (e) { 
			e.preventDefault();
			stop()
		});
		a.addEventListener(actionDown, function (e) { 
			e.preventDefault();
			clickedA();
		});
		b.addEventListener(actionDown, function (e) { 
			e.preventDefault();
			clickedB();
		});
		info.addEventListener(actionDown, function (e) { 
			e.preventDefault();
			displayInfo();
		});
		
		// Hide the instructions to desktop users.
		dom.addClass(document.getElementById("keys"), "hidden");
	}
	
	// Add event listeners for desktop events.
	function wireUpDesktop() {
		debug.showCallstack("wireUpDesktop");
		
		// Wire up key press listeners.
		// https://developer.mozilla.org/en-US/docs/DOM/KeyboardEvent
		addEventListener("keydown", function (e) {
			
			e.preventDefault();
			
			var key = e.keyCode;
			switch (key) {
				case 37: // Left arrow
					moveLeft();
					break;
				case 39: // Right arrow
					moveRight();
					break;
				case 38: // Up arrow 
					moveUp();
					break;
				case 40: // Down arrow
					moveDown();
					break;
				case 32: // SPACEBAR
					displayInfo();
					break;
				case 65: // A key
					break;
				case 83: // S key
			}
		});

		// Add a listener for when the player
		// releases the key and stops the command.
		addEventListener("keyup", function (e) {
			
			e.preventDefault();
			
			var key = e.keyCode;
			switch (key) {
				case 37:
				case 38:
				case 39:
				case 40:
					stop();
					break;
			}
		});
	}
	
	/* UI EVENTS */
	
	// Move sprite to the right.
	function moveRight() {
		debug.showCallstack("moveRight");
		try {
			// Update the game character to move right.   
			game.play.updateChar(moveTypes.right);
		}
		catch (err) {
			debug.writeLine(err);
		}
	}
	
	// Move sprite to the left.
	function moveLeft() {
		debug.showCallstack("moveLeft");
		
		try {
			// Update the game character to move left.   
			game.play.updateChar(moveTypes.left);
		}
		catch (err) {
			debug.writeLine(err);
		}
	}
	
	// Move sprite up on the y-axis.
	function moveUp() {
		debug.showCallstack("moveUp");
		
		try {
			// Update the game character to move up.   
			game.play.updateChar(moveTypes.up);
		}
		catch (err) {
			debug.writeLine(err);
		}
	}
	
	// Move sprite down on the y-axis.
	function moveDown() {
		debug.showCallstack("moveDown");
		
		try {
			// Update the game character to move down.   
			game.play.updateChar(moveTypes.down);
		}
		catch (err) {
			debug.writeLine(err);
		}
	}
	
	// Clicked the "a" action button.
	function clickedA() {
		debug.showCallstack("clickedA");
			
		try {
		
		}
		catch (err) {
			debug.writeLine(err);
		}
	}
	
	// Clicked the "b" action button.
	function clickedB() {
		debug.showCallstack("clickedB");
		
		try {
		
		}
		catch (err) {
			debug.writeLine(err);
		}
	}
	
	// Display the info screen.
	function displayInfo() {
		debug.showCallstack("displayInfo");
		
		try {
			/*if (gameMode == "world") {
				toggleDisplay("info-screen");
				gameMode = "info";
			}
			else {
				toggleDisplay("game-screen");
				gameMode = "world";
			}*/
			game.play.toggleInfo();
		}
		catch (err) {
			debug.writeLine(err);
		}
	}
	
	// Stop movement.
	function stop() {
		try {
			// Update the game character to stop moving.
			game.play.updateChar(moveTypes.none);
		}
		catch (err) {
			debug.writeLine(err);
		}
	}
	
	return {
		initialize: initialize,
		toggleDisplay: toggleDisplay
	};
})();