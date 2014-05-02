var test = (function () {
	
	var svgNS = "http://www.w3.org/2000/svg",
		svgWidth = 900,
		colorScheme = {
			background: "rgba(0,50,100,1)",
			dpad: "rgba(200,200,200,1)",
			action: "rgba(0,200,40,1)"
		};
	
	function initialize(node) {
		addUI(node);
	}
	
	function createSVGNode(type, attributes) {
		var newNode = document.createElementNS(svgNS, type);
		
		for (var i in attributes) {
			if (attributes.hasOwnProperty(i)) {
				newNode.setAttributeNS(null, i, attributes[i]);
			}
		}
		
		return newNode;
	}
	
	function addUI(node) {
		
		//debug.writeLine(node.clientWidth);
		
		svgWidth = node.clientWidth;
		
		var svg = document.createElementNS(svgNS, "svg");
		svg.setAttributeNS(null, "id", "mySVG");
		svg.setAttributeNS(null, "width", svgWidth);
		svg.setAttributeNS(null, "height", "200");
		
		var bg = createSVGNode("rect", 
			{
				width: "100%",
				height: "100%",
				fill: colorScheme.background
			});
		
		var aBtn = createSVGNode("circle",
			{
				id: "a",
				cx: svgWidth - 100,
				cy: 100,
				r: 50,
				fill: colorScheme.action
			});
		
		var bBtn = createSVGNode("circle",
			{
				id: "b",
				cx: svgWidth - 250,
				cy: 100,
				r: 50,
				fill: colorScheme.action
			});
		
		var up = createSVGNode("rect",
			{
				id: "up",
				width: 50,
				height: 50,
				x: 50,
				y: 75,
				fill: colorScheme.dpad
			});
		
		svg.appendChild(bg);
		svg.appendChild(aBtn);
		svg.appendChild(bBtn);
		svg.appendChild(up);
		node.appendChild(svg);
	} 
		
	return {
			initialize: initialize
	};
})();