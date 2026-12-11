/*
    Animation and screen updater for Vikings!!!
    Version 6.0
    Eric Schmidt
    Published: 2012-12-08
    Updated: 2017-01-23
*/
var animation = (function () {

	var canvas,
		ctx,
		tock, // The game timer
		time, // The internal game clock
        clock, // The game clock display
		isWon, // The  game's win condition.
		character, // The game character.
		inputX, // The user input, x and y.
		inputY,
		xCoords, // The external display of the game coordinates.
		yCoords,
		ground,
		facing, // Last horizontal facing direction
		walkTick, // Frame counter for walking cycle
		lastRenderKey; // Track state changes to redraw cleanly on idle

	var SPRITE_FRAME_SIZE = 160,
		SPRITE_DRAW_SIZE = 104,
		SPRITE_BODY_CENTER_X = 46, // Torso center inside 104px draw box
		SPRITE_FEET_OFFSET_Y = 100, // Boot sole baseline inside 104px draw box
		FRAME_IDLE = 0,
		WALK_FRAMES = [1, 2, 3, 4],
		FRAME_JUMP_UP = 5,
		FRAME_JUMP_FALL = 6;

	// Determine which sprite sheet frame to render for the current state.
	function getSpriteFrame() {
		if (character.moveYStatus == moveTypes.jumping) {
			return FRAME_JUMP_UP;
		}
		if (character.moveYStatus == moveTypes.falling) {
			return FRAME_JUMP_FALL;
		}
		if (walkTick > 0 && (character.moveXStatus == moveTypes.left || character.moveXStatus == moveTypes.right)) {
			var step = Math.floor((walkTick - 1) / 3) % WALK_FRAMES.length;
			return WALK_FRAMES[step];
		}
		return FRAME_IDLE;
	}

	// Start the game clock and initialize the level.
	function beginClock() {

		// Reset game settings.
	    time = 0;
	    inputX = moveTypes.none;
	    inputY = moveTypes.none;
	    isWon = false;
		facing = moveTypes.right;
		walkTick = 0;
		lastRenderKey = "";

	    // Initialize the game character grounded flush on ground.y.
	    character = new Sprite(10, ground.y - 78, 50, 78);

	    // Draw the game screen.
	    draw();

	    // Start the game clock.
	    setTimeout(tick, 1000 / 30);
	}

	// Update the game character's position on the screen
	// based upon player input.
	function move(axis, direction) {

		// Determine which axis to update.
		switch (axis) {
			case "x":
				inputX = direction;
				break;
			case "y":
				inputY = direction;
				break;
		}
	}

	// Draw the game game.characters and level.
	function draw() {

		// Check to see if we have the canvas
		// and drawing context.
		if ((!canvas) ||
			(!ctx)) {
			canvas = $("#canvas")[0];
			ctx = canvas.getContext("2d");
		}

		// Clear the canvas.
		canvas.width = canvas.width;

		// Create a scrolling display.
		var offsetX,
			xLimit = ground.width - 300,
			visibleRange = 0;

		// Adjust the viewport.
		if ((character.x > 300) &&
			(character.x <= xLimit)) {
			offsetX = (character.x - 300) * -1;
			visibleRange = character.x - 300;
		}
		else if (character.x > xLimit) {
			offsetX = (xLimit - 300) * -1;
			visibleRange = ground.width - 600;
		}
		else {
			offsetX = 0;
		}

		// Adjust the view of the canvas.
		ctx.translate(offsetX, 0);

		// Draw the ground and blocks behind the character so the Viking stands cleanly in front.
		drawGround();
		drawBlocks(visibleRange);

		// Flip the character horizontally when facing left.
		var frameIndex = getSpriteFrame();
		var drawX = Math.round((character.x + (character.width / 2)) - SPRITE_BODY_CENTER_X);
		var drawY = Math.round((character.y + character.height) - SPRITE_FEET_OFFSET_Y);

		ctx.save();
		if (facing == moveTypes.left) {
			ctx.translate((character.x * 2) + character.width, 0);
			ctx.scale(-1, 1);
		}

		ctx.drawImage(
			images[1],
			frameIndex * SPRITE_FRAME_SIZE,
			0,
			SPRITE_FRAME_SIZE,
			SPRITE_FRAME_SIZE,
			drawX,
			drawY,
			SPRITE_DRAW_SIZE,
			SPRITE_DRAW_SIZE
		);

		// Restore the drawing context.
		ctx.restore();
	}

	// Draw the ground ledge matching either outdoor stone or Mead Hall oak planks.
	function drawGround() {
		if (ground.style === "wood") {
			ctx.fillStyle = "#4d2c14";
			ctx.fillRect(ground.x, ground.y, ground.width, ground.height);
			ctx.fillStyle = "#8a5628";
			ctx.fillRect(ground.x, ground.y, ground.width, 4);
			ctx.fillStyle = "#2b1608";
			ctx.fillRect(ground.x, ground.y, ground.width, 1);
			ctx.fillRect(ground.x, ground.y + 10, ground.width, 1);
			return;
		}
		ctx.fillStyle = "#3c4654";
		ctx.fillRect(ground.x, ground.y, ground.width, ground.height);
		ctx.fillStyle = "#6e7d8f";
		ctx.fillRect(ground.x, ground.y, ground.width, 3);
		ctx.fillStyle = "#4d6b3c";
		ctx.fillRect(ground.x, ground.y, ground.width, 2);
		ctx.fillStyle = "#1a1f26";
		ctx.fillRect(ground.x, ground.y, ground.width, 1);
	}

	// Draw the level blocks
	function drawBlocks(visibleRange) {
		// Draw the level blocks.
		var block;

		for (var i = 0; i < blocks.length; i++) {
			block = blocks[i];

			// Check to see if the block is visible.
			if ((block.x < (visibleRange + 600)) &&
				((block.x + block.width) > visibleRange)) {

				// Draw stacked mead barrels.
				if (block.sprite === "barrel") {
					ctx.drawImage(
						images[2],
						block.x,
						block.y,
						block.width,
						block.height
					);
				}
				// Draw horizontal single-log platforms.
				else if (block.sprite === "log") {
					ctx.drawImage(
						images[3],
						block.x,
						block.y,
						block.width,
						block.height
					);
				}
				// If the block has an image, draw the rock cliff hand-hold flush with the walkable top edge.
				else if (block.url) {
					var ledgeW = block.width + 12;
					var ledgeH = Math.round(ledgeW * (images[0].height / images[0].width));
					ctx.drawImage(
						images[0],
						block.x - 6,
						block.y,
						ledgeW,
						ledgeH
					);
				}
				// Draw non-image wooden bridges and tall pillars with cohesive 16-bit trim.
				else if (block.height <= 8) {
					ctx.fillStyle = "#6e3b18";
					ctx.fillRect(block.x, block.y, block.width, block.height);
					ctx.fillStyle = "#a86432";
					ctx.fillRect(block.x, block.y, block.width, 2);
					ctx.strokeStyle = "#1a1f26";
					ctx.lineWidth = 1;
					ctx.strokeRect(block.x + 0.5, block.y + 0.5, block.width - 1, block.height - 1);
				}
				else if (block.style === "wood") {
					ctx.fillStyle = "#5c3416";
					ctx.fillRect(block.x, block.y, block.width, block.height);
					ctx.fillStyle = "#8c562a";
					ctx.fillRect(block.x + 2, block.y + 2, 5, block.height - 4);
					ctx.fillStyle = "#361c0a";
					ctx.fillRect(block.x + block.width - 6, block.y + 2, 4, block.height - 4);
					ctx.strokeStyle = "#1a0e05";
					ctx.lineWidth = 2;
					ctx.strokeRect(block.x + 1, block.y + 1, block.width - 2, block.height - 2);
				}
				else {
					ctx.fillStyle = "#3e4856";
					ctx.fillRect(block.x, block.y, block.width, block.height);
					ctx.fillStyle = "#6b7b8e";
					ctx.fillRect(block.x + 2, block.y + 2, 4, block.height - 4);
					ctx.fillStyle = "#262d38";
					ctx.fillRect(block.x + block.width - 5, block.y + 2, 3, block.height - 4);
					ctx.strokeStyle = "#14181f";
					ctx.lineWidth = 2;
					ctx.strokeRect(block.x + 1, block.y + 1, block.width - 2, block.height - 2);
				}
			}
		}
	}

	// Execute the main game sequence.
	// Fire 30 times per second.
	function tick() {

		// Update the game.character's horizontal movement
		// status based upon user input.
		character.moveXStatus = inputX;
		if (inputX == moveTypes.left || inputX == moveTypes.right) {
			facing = inputX;
		}

		// Update the game.character's vertical movement status based upon user input.
		// Do not change the input if the character is jumping or falling.
	    if ((inputY != moveTypes.none) &&
            (character.moveYStatus == moveTypes.none)) {

	        // Change the game character's moving status.
	        character.moveYStatus = inputY;
	        character.airTime = 0;

	        // Clear the jump command after changing.
	        inputY = moveTypes.none;
	    }

	    // Update the location of the game character.
		var prevX = character.x;
	    character.update();

		// Advance walk animation timer only while actually moving horizontally on solid ground/platforms.
		if (character.moveYStatus == moveTypes.none &&
			character.x !== prevX &&
			(character.moveXStatus == moveTypes.left || character.moveXStatus == moveTypes.right)) {
			walkTick++;
		}
		else {
			walkTick = 0;
		}

	    // Redraw whenever position, facing, or animation frame changes.
		var renderKey = character.x + "|" + character.y.toFixed(2) + "|" + facing + "|" + getSpriteFrame();
	    if (renderKey !== lastRenderKey) {
			lastRenderKey = renderKey;
	        draw();
	    }

	    // Check to see if the player has
	    // completed the level.
	    if ((character.x + character.width) >=
            (ground.width - 10)) {
	        isWon = true;
	        win();
	    }

	    // Update the game clock.
	    updateClock();

	    // Update the displayed coordinates.
	    updateCoords();

	    // Restart the game sequence.
	    if (!isWon) {
	        tock = setTimeout(tick, 1000 / 30);
	    }
	}

	// Update the game clock.
	function updateClock() {

		var newTime = time;

		if (!clock) {
		    clock = $("#clock")[0];
		}

		// Increase the time variable once every second.
		newTime = newTime + (1000 / 30);
		time = newTime;

		// Display the new time in seconds.
		clock.innerText = (newTime / 1000).toFixed();
	}

	// Update the displayed location of game character.
	function updateCoords() {

	    if ((!xCoords) ||
            (!yCoords)) {
	        xCoords = $("#x-coord")[0];
	        yCoords = $("#y-coord")[0];
	    }

		xCoords.innerText = character.x;
		yCoords.innerText = character.y.toFixed(2);
	}

    // Cancel the main game sequence if the player has
    // finished the level and load next level.
	function win() {
		console.log("win");

		// Clear the game timer and character data.
		clearTimeout(tock);

        // Reload the game display.
		page.changeLevel(time);
	}

    // Set the object for the ground variable.
	function setGround(_ground) {
		ground = _ground;
	}

	function getGround() {
		return ground;
	}

	return {
        beginClock: beginClock,
        draw: draw,
        ground: getGround,
        move: move,
        setGround: setGround,
		win: win
	};

})();