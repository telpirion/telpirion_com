page.display = (function () {
	
	// Define the units for the drawing.
	var units = 60,
		canvas,
		ctx;
	
	// Draw game sprites on the canvas.
	function draw() {
		//debug.writeLine("draw called");
		
		// Check to have the drawing context.
		if (!ctx) {
			getContext();
		}
		
		// Clear the canvas.
		canvas.width = canvas.width
		
		// Get the game character.
		// NOTE: Maybe pushing to much data?
		var character = game.play.getChar();
		
		// Draw the character on the screen.
		ctx.fillStyle = character.color;
		ctx.fillRect(character.x * units,
			character.y * units, 
			units, 
			units);
			
	}
	
	// Get the canvas element and the drawing context.
	function getContext() {
		debug.showCallstack("getContext");
		
		// Get the canvas element and drawing context.
		canvas = dom.getNode("canvas");
		ctx = canvas.getContext("2d");
	}
	
	// Display a dialog message to the player.
	function showDialog(message) {
		debug.showCallstack("showDialog"); 
		
		// Get the game screen and create
		// the dialog box element.
		var dialog = dom.getNode("dialog");
		
		// Clear the existing HTML from the dialog.
		dialog.innerHTML = "";
		
		var close = dom.createNode("span",
			null,
			"&nbsp[Close]");
			
		close.addEventListener("click", function (e) {
			clearDialog();
		});
		
		// Add the message and a close button.
		dialog.appendChild(document.createTextNode(message));
		dialog.appendChild(close);
		
		// Show the dialog.
		dom.removeClass(dialog, "hidden");
	}
	
	// Clear the dialog screen from the player.
	function clearDialog() {
		debug.showCallstack("clearDialog"); 
		
		// Get the game screen and create
		// the dialog box element.
		var dialog = dom.getNode("dialog");
		
		// Clear the existing HTML from the dialog.
		dialog.innerHTML = "";
		
		// Hide the dialog from sight.
		dom.addClass(dialog, "hidden");
	}
	
	// Update the the area name displayed on the
	// game screen.
	function updateLocation(name) {
		debug.showCallstack("updateLocation");
		
		dom.getNode("location").innerHTML = name;
	}
	
	// Display the character's information screen.
	function showCharInfo(character, location) {
		debug.showCallstack("showCharInfo");
		
		dom.getNode("info-location").innerHTML = location;
		dom.getNode("x-coord").innerHTML = 
			(Number(character.x.toFixed(0)) + 1).toString();
		dom.getNode("y-coord").innerHTML = 
			(Number(character.y.toFixed(0)) + 1).toString();
		
		// Populate inventory list.
		dom.getNode("inventory").innerHTML = "";
		var inventory = character.inventory,
			item;
		for (var i = 0; i < inventory.length; i++) {
			item = dom.createNode("div",
				[],
				inventory[i]);
			
			dom.getNode("inventory").appendChild(item);
		}
	}
	
	return {
		draw: draw,
		showDialog: showDialog,
		clearDialog: clearDialog,
		updateLocation: updateLocation,
		showCharInfo: showCharInfo
	};
})();