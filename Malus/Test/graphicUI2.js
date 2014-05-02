var graphicUI = (function () {
	
	var svg,
		svgWidth,
		svgHeight = 200,
		svgNS = "http//www.w3.org/2000/svg", 
		colorScheme = {
			background: "rgba(0,50,100,1)",
			dpad: "rgba(200,200,200,1)",
			action: "rgba(0,200,40,1)"
		};
	
	// Add an svg group "controller" below
	// the specified node in the document.
	function initialize(node) {
		debug.writeLine("initialize");
		
		// Add an svg element to the document.
		addUI(node);
	}
	
	// Build HTML elements dynamically.
	function createSVGNode(type, attributes) {
		debug.writeLine("createSVGNode");
				
		var node = document.createElementNS(svgNS, type);
		
		// If attributes ar present, apply to the element.
		if (attributes != null){
			for (var i = 0; i < attributes.length; i++){
				//node.setAttributeNS(svgNS, attributes[i][0], 
					//attributes[i][1])
				node.setAttributeNS(null, attributes[i][0], 
					attributes[i][1]);
			}
		}
		
		return node;
	}
	
	// Adds a new svg element to the document
	// for the graphical UI.
	function addUI(node) {
		debug.writeLine("addUI");
		
		//svgWidth = node.width;
		/*svg = createSVGNode("svg",
			[["id", "graphic-ui"],
			["version", "1.1"],
			["baseProfile", "full"],
			["width", svgWidth],
			["height", svgHeight]]);
		
		// Add the new canvas right after the node.
		node.parentNode.insertBefore(svg, node.nextSibling);*/
		
		//svg = document.getElementById("my-svg");
		
		/*var bg = createSVGNode("rect",
			[["width", "100%"],
			["height", "100%"],
			["fill", colorScheme.background]]);*/
		
		var myRect = document.createElementNS(svgNS, "rect");
		myRect.setAttributeNS(null, "width", "100%");
		myRect.setAttributeNS(null, "height", "100%");
		myRect.setAttributeNS(null, "fill", "green");
		
		document.getElementById("mySVG").appendChild(myRect);
	}
	
	// Add a handler to the specified
	// event on the specified button.
	function addHandler(buttonId, event, handler) {
		debug.writeLine("addHandler");
		
	}
	
	// Change the colors of the controller.
	function changeColors(options) {
		debug.writeLine("changeColors");
		
	}
	
	return {
		initialize: initialize,
		addHandler: addHandler,
		changeColors: changeColors
	};
})()