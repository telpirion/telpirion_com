var page = {
		ui: 0,
		display: 0
	},
	game = {
		stages: 0,
		data: 0,
		play: 0
	};

// When the game page loads, load the scripts, 
// images, and start butttons.
window.onload = function() {
		
	debug.writeLine("Window load start.");
		
	// Create a list of the scripts to load
	var scripts = [
		"page-ui.js",
		"game-stages.js",
		"game-data.js",
		"game-play.js",
		"mechanics.js",
		"page-display.js"
	];
		
	// Load game scripts into memory.
	loader.loadScripts(scripts, function() {
		
		var gameStart,
			startEvent,
			message = document.getElementById("load-screen");
		
		// Tell the user that the game has loaded.
		message.innerHTML = "<div class='headingone'>Malus</div><br/><br/>";
		message.addEventListener("touchstart", function () {});
		
		if (typeof message.ontouchstart != "undefined") {   
			// Create a button for tablet users to start the game.
			gameStart = dom.createNode("div",
				[["id", "touch"],
				["class", "option"],
				["style", "width:300px"]],
				"Touch to start");
				
			startEvent = "touchstart";
		}
		else {
			// Create a button for desktop users to start the game.
			gameStart = dom.createNode("div",
				[["id", "desktop"],
				["class", "option"],
				["style", "width:300px"]],
				"Click to start");
			
			startEvent = "mousedown";
		}
		
		message.appendChild(gameStart);
		
		var launch = function (target) {
			debug.showCallstack("launch");
			page.ui.initialize(target.id);
		}
		
		// Add event listeners.
		gameStart.addEventListener(startEvent, function(e) {
			launch(e.target);
		});
	});
}