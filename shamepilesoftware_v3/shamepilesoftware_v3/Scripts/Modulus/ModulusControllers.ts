module Modulus.Controllers {

    // The top-level ViewModel.
    class ModulusController {
        public static $inject: string[] = ["$scope", "$rootScope", '$route', '$routeParams', '$location', "playerSettings"];

        constructor(
            $scope: Modulus.Types.ModulusScope,
            $rootScope: ng.IRootScopeService,
            $route: ng.route.IRoute,
            $routeParams: ng.route.IRouteParamsService,
            $location: ng.ILocationService,
            playerSettings: Services.PlayerSettingsService
            ) {
            $scope.userCharacter = playerSettings.loadCharacter() || undefined;
            $scope.$route = $route;
            $scope.$location = $location;
            $scope.$routeParams = $routeParams;
        }
    }

    // The ViewModel for the menu page.
    class MenuController {
        public static $inject: string[] = ["$scope", "$rootScope", "Constants", "$location", "$route", "$routeParams"];

        constructor(
            $scope: Modulus.Types.MenuScope,
            $rootScope: ng.IRootScopeService,
            Constants: Resources.Constants,
            $location: ng.ILocationService,
            $route: ng.route.IRoute,
            $routeParams: ng.route.IRouteParamsService,
            winjs: any
            ) {
            $scope.Resources = Constants;

            $scope.startModule = () => {
                $location.path("/characterSelect");
            };

            $scope.createCharacter = () => {
                $location.path("/Character");
            }
        }
    }

    // The ViewModel for the character page.
    class CharacterController {
        public static $inject: string[] = ["$scope", "$rootScope", "d20Service", "Constants", "$route", "$routeParams", "$location", "playerSettings"];

        private _playerSettings: Services.PlayerSettingsService;
        private _$rootScope: ng.IRootScopeService;

        constructor(
            $scope: Types.CharacterScope,
            $rootScope: ng.IRootScopeService,
            d20Service: Services.D20Service,
            Constants: Resources.Constants,
            $route: ng.route.IRoute,
            $routeParams: ng.route.IRouteParamsService,
            $location: ng.ILocationService,
            playerSettings: Services.PlayerSettingsService
            ) {
            $scope.d20Rules = d20Service;
            $scope.Resources = Constants;
            $scope.currCharacterName = "";
            this._playerSettings = playerSettings;
            this._$rootScope = $rootScope;

            $scope.classTypes = (() => {
                var classes: Array<Object> = new Array<Object>();
                for (var i in d20Rules.CharacterClassType) {
                    if ((<any>d20Rules.CharacterClassType).hasOwnProperty(i)) {
                        if (!isNaN(i)) {
                            classes.push({ text: (<any>d20Rules.CharacterClassType)[i], id: i });
                        }
                    }
                }
                return classes;
            })();

            $scope.currCharacterClass = { obj: $scope.classTypes[0] };

            $scope.roll = () => {
                var name: string = $scope.currCharacterName;
                var charClass: any = $scope.currCharacterClass;
                var charClassVal: number = Number(charClass.obj.id);
                $scope.character = $scope.d20Rules.CharacterFactory(name, charClassVal);
            }

            // Save the user's current character.
            $scope.save = () => {
                this.saveCharacter($scope.character);
                $location.path("/Game");
            }
        }

        // Save the character to local storage.
        private saveCharacter(character: d20Rules.Character) {
            this._playerSettings.saveCharacter(character);
            //this._$rootScope["userCharacter"] = character; // Getting the character back out of the root scope is _hard_.
        }
    }

    // The ViewModel for the character select screen.
    class CharacterSelectController {
        public static $injext: string[] = ["$scope", "$rootScope", "Constants", "$route", "$routeParams", "$location", "playerSettings"];

        constructor(
            $scope: Types.CharacterSelectScope,
            $rootScope: ng.IRootScopeService,
            Constants: Resources.Constants,
            $route: ng.route.IRouteService,
            $routeParams: ng.route.IRouteParamsService,
            $location: ng.ILocationService,
            playerSettings: Services.PlayerSettingsService
            ) {
            $scope.Resources = Constants;
            $scope.character = playerSettings.loadCharacter();
            $scope.startGame = this.startGame.bind($location);
        }

        private startGame(): void {
            (<any>this).path("/Game");
        }
    }

    // The ViewModel for the game page.
    class GameController {
        public static $inject: string[] = ["$scope", "$rootScope", "d20Service", "Constants", "$route", "$routeParams", "$location", "playerSettings"];

        constructor(
            $scope: Modulus.Types.GameScope,
            $rootScope: ng.IRootScopeService,
            d20Service: Modulus.Services.D20Service,
            Constants: Resources.Constants,
            $route: ng.route.IRouteService,
            $routeParams: ng.route.IRouteParamsService,
            $location: ng.ILocationService,
            playerSettings: Services.PlayerSettingsService
            ) {
            $scope.Resources = Constants;
            $scope.d20Service = d20Service;

            $scope.character = playerSettings.loadCharacter() || undefined;
            $scope.enemy = d20Service.MonsterFactory("Goblin", d20Rules.MonsterType.Goblin);

            (<any>window).WinJS.UI.processAll();
        }
    }

    angular.module("Modulus")
        .controller("modulusController", ModulusController)
        .controller("menuController", MenuController)
        .controller("characterController", CharacterController)
        .controller("gameController", GameController)
        .controller("characterSelectController", CharacterSelectController);
} 