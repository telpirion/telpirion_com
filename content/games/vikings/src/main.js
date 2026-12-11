/*
    Entry point for Vikings!!!
    Version 6.1
    Eric Schmidt
    Published: 2012-12-08
    Updated: 2018-12-26
*/
let images = [];

// Start the Vikings!!! game sequence.
window.onload = function () {
  // Create a list of the images to load.
  var imageNames = [
    "/images/block.png?v=2",
    "/images/viking-sprite-sheet.png?v=2",
    "/images/barrel.png?v=1",
    "/images/log-platform.png?v=1"
  ];

  console.log("start game load");

  var loaders = imageNames.map(function (src, index) {
    return $.Deferred(function (deferred) {
      var img = new Image();
      img.onload = function () {
        images[index] = img;
        deferred.resolve();
      };
      img.src = src;
    });
  });

  $.when.apply($, loaders).done(function () {
    // Tell the user that the game has loaded.
    // Create buttons for the user to select game experience.
    var message = $("#message")[0];
    message.innerHTML = "Loading complete!<br/><br/>";

    // Define a handler for the start game button.
    var launch = function (target) {
      // Set up the game screen.
      page.startGame(target.id);
    };

    // Detect support for gestures on device.
    message.setAttribute("touchstart", function () {});
    console.log(typeof message.ontouchstart);

    $(message).append(
      "<button id='start' class='button primary'>Start Game</button>"
    );

    // Add event listeners.
    $("#start").click(function (e) {
      launch(e.target);
    });
  });
};
