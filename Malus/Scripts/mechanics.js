// An enum for storing expressing movement status.
var moveTypes = {
	none: "none",
	right: "right",
	left: "left",
	up: "up",
	down: "down"
};
	
// Define a base class for game characters.
function Sprite(x, y, dialogs) {
	debug.showCallstack("Sprite");
	
	this.x = Number(x);
	this.y = Number(y);
	this.color = "rgba(0,0,0,1)";
	this.moveStatus = moveTypes.none;
	this.move = 0.2;
	this.storyDialogs = dialogs;
	this.name = "";
	this.inventory = [];
}
	
// Update the sprite's position in the game level.
Sprite.prototype.update = function() {
	debug.showCallstack("update");
	
	if (this.moveStatus != moveTypes.none) {
		switch (this.moveStatus) {
			case moveTypes.right:
				this.x = this.x + this.move;
				break;
			case moveTypes.left:
				this.x = this.x - this.move;
				break;
			case moveTypes.up:
				this.y = this.y - this.move;
				break;
			case moveTypes.down:
				this.y = this.y + this.move;
				break;
			default:
				break;
		}
	}
}