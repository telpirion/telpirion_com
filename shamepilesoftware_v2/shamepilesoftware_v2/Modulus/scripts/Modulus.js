var Modulus;
(function (Modulus) {
    var app = angular.module("Modulus", ["ngRoute"]);
    var AppConfig = (function () {
        function AppConfig($routeProvider, $locationProvider) {
            $routeProvider.when('/Menu', {
                templateUrl: 'scripts/Templates/Menu/menu.html',
                controller: 'menuController'
            }).when("/characterSelect", {
                templateUrl: "scripts/Templates/CharacterSelect/characterSelect.html",
                controller: "characterSelectController"
            }).when('/Game', {
                templateUrl: 'scripts/Templates/Game/game.html',
                controller: 'gameController'
            }).when('/Character', {
                templateUrl: 'scripts/Templates/Character/character.html',
                controller: 'characterController'
            }).otherwise('/Menu');
        }
        AppConfig.$inject = ["$routeProvider", "$locationProvider"];
        return AppConfig;
    })();
    app.config(AppConfig);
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
    var MenuController = (function () {
        function MenuController($scope, $rootScope, Constants, $location, $route, $routeParams) {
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
                for (var i in Modulus.Services.d20Rules.CharacterClassType) {
                    if (Modulus.Services.d20Rules.CharacterClassType.hasOwnProperty(i)) {
                        if (!isNaN(i)) {
                            classes.push({ text: Modulus.Services.d20Rules.CharacterClassType[i], id: i });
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
            $scope.save = function () {
                _this.saveCharacter($scope.character);
                $location.path("/Game");
            };
        }
        CharacterController.prototype.saveCharacter = function (character) {
            this._playerSettings.saveCharacter(character);
        };
        CharacterController.$inject = ["$scope", "$rootScope", "d20Service", "Constants", "$route", "$routeParams", "$location", "playerSettings"];
        return CharacterController;
    })();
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
    var GameController = (function () {
        function GameController($scope, $rootScope, d20Service, Constants, $route, $routeParams, $location, playerSettings) {
            $scope.Resources = Constants;
            $scope.d20Service = d20Service;
            $scope.character = playerSettings.loadCharacter() || undefined;
            window.WinJS.UI.processAll();
        }
        GameController.$inject = ["$scope", "$rootScope", "d20Service", "Constants", "$route", "$routeParams", "$location", "playerSettings"];
        return GameController;
    })();
    app.controller("modulusController", ModulusController).controller("menuController", MenuController).controller("characterController", CharacterController).controller("gameController", GameController).controller("characterSelectController", CharacterSelectController);
})(Modulus || (Modulus = {}));
//# sourceMappingURL=Modulus.js.map