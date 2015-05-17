var Modulus;
(function (Modulus) {
    var Controllers;
    (function (Controllers) {
        // The top-level ViewModel.
        var ModulusController = (function () {
            function ModulusController($scope, $rootScope, $route, $routeParams, $location, playerSettings) {
                $scope.userCharacter = playerSettings.loadCharacter() || undefined;
                $scope.$route = $route;
                $scope.$location = $location;
                $scope.$routeParams = $routeParams;
            }
            ModulusController.$inject = ["$scope", "$rootScope", '$route', '$routeParams', '$location', "playerSettings"];
            return ModulusController;
        })();
        // The ViewModel for the menu page.
        var MenuController = (function () {
            function MenuController($scope, $rootScope, Constants, $location, $route, $routeParams, winjs) {
                $scope.Resources = Constants;
                $scope.startModule = function () {
                    $location.path("/characterSelect");
                };
                $scope.createCharacter = function () {
                    $location.path("/Character");
                };
            }
            MenuController.$inject = ["$scope", "$rootScope", "Constants", "$location", "$route", "$routeParams"];
            return MenuController;
        })();
        // The ViewModel for the character page.
        var CharacterController = (function () {
            function CharacterController($scope, $rootScope, d20Service, Constants, $route, $routeParams, $location, playerSettings) {
                var _this = this;
                $scope.d20Rules = d20Service;
                $scope.Resources = Constants;
                $scope.currCharacterName = "";
                this._playerSettings = playerSettings;
                this._$rootScope = $rootScope;
                $scope.classTypes = (function () {
                    var classes = new Array();
                    for (var i in d20Rules.CharacterClassType) {
                        if (d20Rules.CharacterClassType.hasOwnProperty(i)) {
                            if (!isNaN(i)) {
                                classes.push({ text: d20Rules.CharacterClassType[i], id: i });
                            }
                        }
                    }
                    return classes;
                })();
                $scope.currCharacterClass = { obj: $scope.classTypes[0] };
                $scope.roll = function () {
                    var name = $scope.currCharacterName;
                    var charClass = $scope.currCharacterClass;
                    var charClassVal = Number(charClass.obj.id);
                    $scope.character = $scope.d20Rules.CharacterFactory(name, charClassVal);
                };
                // Save the user's current character.
                $scope.save = function () {
                    _this.saveCharacter($scope.character);
                    $location.path("/Game");
                };
            }
            // Save the character to local storage.
            CharacterController.prototype.saveCharacter = function (character) {
                this._playerSettings.saveCharacter(character);
                //this._$rootScope["userCharacter"] = character; // Getting the character back out of the root scope is _hard_.
            };
            CharacterController.$inject = ["$scope", "$rootScope", "d20Service", "Constants", "$route", "$routeParams", "$location", "playerSettings"];
            return CharacterController;
        })();
        // The ViewModel for the character select screen.
        var CharacterSelectController = (function () {
            function CharacterSelectController($scope, $rootScope, Constants, $route, $routeParams, $location, playerSettings) {
                $scope.Resources = Constants;
                $scope.character = playerSettings.loadCharacter();
                $scope.startGame = this.startGame.bind($location);
            }
            CharacterSelectController.prototype.startGame = function () {
                this.path("/Game");
            };
            CharacterSelectController.$injext = ["$scope", "$rootScope", "Constants", "$route", "$routeParams", "$location", "playerSettings"];
            return CharacterSelectController;
        })();
        // The ViewModel for the game page.
        var GameController = (function () {
            function GameController($scope, $rootScope, d20Service, Constants, $route, $routeParams, $location, playerSettings) {
                $scope.Resources = Constants;
                $scope.d20Service = d20Service;
                $scope.character = playerSettings.loadCharacter() || undefined;
                $scope.enemy = d20Service.MonsterFactory("Goblin", 0 /* Goblin */);
                window.WinJS.UI.processAll();
            }
            GameController.$inject = ["$scope", "$rootScope", "d20Service", "Constants", "$route", "$routeParams", "$location", "playerSettings"];
            return GameController;
        })();
        angular.module("Modulus").controller("modulusController", ModulusController).controller("menuController", MenuController).controller("characterController", CharacterController).controller("gameController", GameController).controller("characterSelectController", CharacterSelectController);
    })(Controllers = Modulus.Controllers || (Modulus.Controllers = {}));
})(Modulus || (Modulus = {}));
//# sourceMappingURL=ModulusControllers.js.map