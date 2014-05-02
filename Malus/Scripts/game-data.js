game.data = (function () {
	
	var xmlDoc;
	
	// Get the data from the XML data storage.
	function getData(filename, callback) {
		debug.showCallstack("getData");
		
		var dataURL = "Data/" + filename;
		
		var xhr = new XMLHttpRequest();
		xhr.onload = function() {
			loadData(xhr.responseXML, callback);
			//if (callback) {
			//	callback();
			//}
		}
		xhr.onerror = function() {
			debug.writeLine("Error opening: " + location);
		}
		xhr.open("GET", dataURL);
		xhr.responseType = "document";
		xhr.send();
	}
	
	// Load the data into the exposed properties.
	function loadData(doc, callback) {
		debug.showCallstack("loadData");
		
		xmlDoc = doc;
		
		var title = "",
			location,
			startAction,
			dialogs,
			blocks = [],
			npcs = {},
			background;
		
		try {
			
			// Get the location title.
			title = getSimpleXML("friendlyName");
			//debug.writeLine(title);
			
			// Get the starting action for the location.
			startAction = getSimpleXML("startAction");
			//debug.writeLine(startAction);
			
			// Get the location name.
			location = getSimpleXML("name");
			
			// Get the location dialogs.
			dialogs = getDialogs();
			//debug.writeLine(dialogs.prologue);
			
		}
		catch (err) {
			debug.writeLine(err);
		}
		finally {
			
			if (callback) {
				callback({
					title: title,
					location: location,
					startAction: startAction,
					dialogs: dialogs
				});
			}
		}
	}
	
	// Get the value of an XML element that has a 
	// max occurrence of 1 and return value.
	function getSimpleXML(element) {
		debug.showCallstack("getSimpleXML:" + element);
		
		var start = xmlDoc.getElementsByTagName(element);
		
		return start[0].textContent;
	}
	
	// Get all of the dialog text for the location.
	function getDialogs() {
		debug.showCallstack("getDialogs");
		
		// Get the dialogs element from the data.
		var dialogXML = xmlDoc.getElementsByTagName("dialogs")[0],
			dialogsObj = {},
			dialog;
		
		// Iterate over all of the dialogs in the XML and
		// store them in an object.
		for (var i = 0; i < dialogXML.childNodes.length; i++) {
			dialog = dialogXML.childNodes[i];
			if (dialog.nodeName == "dialog") {
				dialogsObj[dialog.getAttribute("id")] = dialog.textContent;
			}
		}
		
		return dialogsObj;
	}
	
	return {
		getData: getData
	};
})();