var animation = (function () {
	
	// Adjust the size of the canvas to extend the
	// width of the display.
	function adjustCanvasSize() {
		
		// Detect the size of the screen.
		var screenWidth = window.innerWidth;
		
		// Adjust the canvas size.
		canvasWidth = screenWidth;
		canvasHeight = (screenWidth / 3) * 2;
		canvas.setAttribute("height", canvasHeight);
		canvas.setAttribute("width", canvasWidth);
	}
	
	return {
	
	};
})();