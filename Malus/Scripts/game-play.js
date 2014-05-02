game.play = (function () {
	
	var title,
		locationName,
		startAction,
		dialogs,
		blocks,
		npcs,
		background,
		character,
		isStop,
		tock,
		gameMode;
			
	// Load a new area into the game.
	function startArea(data) {
		debug.showCallstack("startArea");
		
		// Set local game variables.
		title = data.title,
		dialogs = data.dialogs,
		locationName = data.location,
		startAction = data.startAction,
		isStop = false,
		gameMode = "world";
		
		// Update the area data.
		page.display.updateLocation(title);
		
		// Execute the start action.
		if (startAction.indexOf("dialog", 0) > 0) {
			var action = JSON.parse(startAction);
			checkDialog(action.dialog);
		}
		
		// Show the game screen.
		page.ui.toggleDisplay("game-screen");
		
		// Start the game clock.
		tick();
	}
	
	// Update the game character and enemies'
	// positions every 30th of a second.
	function tick() {
		//debug.writeLine("tick");
		
		if (gameMode == "world") {
			
			// Update the character object.
			character.update();
			
			// Draw the game sprites on the screen.
			page.display.draw();
		}
		
		// Restart the game sequence.
		if (!isStop) {
			tock = setTimeout(tick, 1000 / 30);
		}
	}
	
	// Stop the game timer / cycle.
	function stopClock() {
		debug.showCallstack("stopClock");
		
		clearTimeout(tock);
	}
	
	// Update the character's position
	function updateChar(direction) {
		debug.showCallstack("updateChar");
		
		// Change the direction the character is moving.
		character.moveStatus = direction;
	}
	
		// Get the current state of the character
	// and return it to the calling code.
	function getChar() {
		debug.showCallstack("getChar");
		
		return character;
	}
	
	// Create a new character.
	function setChar(x, y, dialogs, inventory) {
		debug.showCallstack("setChar");
		
		character = new Sprite(x, y, dialogs);
		character.inventory = inventory;
	}
	
	// Return the current location.
	function getLocation() {
		debug.showCallstack("getLocation");
		
		return locationName;
	}
	
	// Check the character to see if this story dialog 
	// has been displayed before.
	function checkDialog(dialogID) {
		debug.showCallstack("checkDialog");
		
		// Check to see whether the player has seen this
		// dialog already.
		if (character.storyDialogs.indexOf(dialogID, 0) < 0) {
			page.display.showDialog(dialogs[dialogID]);
			character.storyDialogs.push(dialogID);
			
			//debug.writeLine(character.storyDialogs[0]);
		}
	}
	
	// Switch the game between world and info mode.
	function toggleInfo(){
		debug.showCallstack("toggleInfo");
		
		if (gameMode == "world") {
			gameMode = "info";
			page.display.showCharInfo(character, title);
			page.ui.toggleDisplay("info-screen");
		}
		else {
			gameMode = "world";
			page.ui.toggleDisplay("game-screen");
		}
	}
	
	return {
		startArea: startArea,
		updateChar: updateChar,
		getChar: getChar,
		setChar: setChar,
		getLocation: getLocation,
		toggleInfo: toggleInfo,
		stopClock: stopClock
	};
})();