game.stages = (function () {
	
	var saveName = "Malus",
		saveData = {
			charX: 0,
			charY: 0,
			location: 0,
			dialogs: 0
		};
	
	// Begin a new game.
	function startGame(isContinue) {
		debug.showCallstack("startGame");
		
		// Determine whether to load save data or not.
		if (isContinue) {
			var gameData = loadGame();
			
			// If there is no saved data, then 
			// start a brand new game.
			if (!gameData) {
				createNewGame();
			}
			else {
				
				// Apply saved game data to saveData object.
				saveData.location = gameData.area;
				
				// Create the character data.
				game.play.setChar(Number(gameData.x), 
					Number(gameData.y),
					gameData.dialogs,
					gameData.inventory);
			}
		}
		else {
			createNewGame();
		}
		
		//debug.writeLine(saveData);
		//TODO: Loading routine and toggleDisplay?
		
		game.data.getData(saveData.location + ".xml", function (result) {
			//debug.writeLine("callback called");
			
			game.play.startArea(result);
		}); 
	}
	
	// Create the data for a new game.
	function createNewGame() {
		debug.showCallstack("createNewGame");
		
		saveData.location = "s1-a1";
		
		// Set the new character data in the
		// game play object.
		game.play.setChar(5, 5, [], ["Walking stick"]);
	}
	
	// Load the data from the most recently saved game.
	function loadGame() {
		debug.showCallstack("loadGame");
		
		// Try to get save game data from localStorage.
		var data = localStorage.getItem(saveName);
		
		//debug.writeLine(data);
		
		// If save game data exists,return it
		// to the calling code.
		if (data != "undefined") {
			
			// Convert the data into an object.
			var gameData = JSON.parse(data);
			
			//debug.writeLine(gameData.area);
			return gameData;
		}
		return null;
	}
	
	// Save the current data from the game.
	function saveGame(command) {
		debug.showCallstack("saveGame");
		
		// Create the save game data as a string.
		var gameData = createSaveGame();
		
		localStorage.setItem(saveName, gameData);
		
		if (command) {
			command();
		}
	}
	
	// TODO: Move to game.data?
	// Converts the game data into JSON.
	function createSaveGame() {
		debug.showCallstack("createSaveGame");
		
		// Get the game character data and location.
		var location = game.play.getLocation(),
			character = game.play.getChar();
		
		// Create an object for the data.	
		var gameData = {
			area: location,
			x: character.x,
			y: character.y,
			dialogs: character.storyDialogs,
			inventory: character.inventory
			},
			gameDataStr;
		
		//debug.writeLine(gameData.dialogs);
		
		// Convert the gameData object to a string.
		gameDataStr = JSON.stringify(gameData);
		//debug.writeLine(gameDataStr);
		
		return gameDataStr;
	}
	
	return {
		startGame: startGame,
		loadGame: loadGame,
		saveGame: saveGame
	};
})()