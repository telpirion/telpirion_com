module Modulus.Types {

    export interface ModulusScope extends ng.IScope {
        $route: ng.route.IRoute;
        $routeParams: ng.route.IRouteParamsService;
        $location: ng.ILocationService;
        game: any;
        moduleList: Array<string>;
        gameState: GameState;
        getModules: () => void;
        userCharacter: Services.d20Rules.Character;
    };

    export interface MenuScope extends ng.IScope {
        $route: ng.route.IRoute;
        $rootScope: ng.IRootScopeService;
        $routeParams: ng.route.IRouteParamsService;
        $location: ng.ILocationService;
        Resources: Resources.Constants;
        startModule: (moduleName: string) => void;
        createCharacter: () => void;
    };
    
    export interface CharacterScope extends ng.IScope {
        Resources: Resources.Constants;
        d20Rules: Services.D20Service;
        character: Services.d20Rules.Character;
        classTypes: Array<Object>;
        currCharacterName: string;
        currCharacterClass: { obj: Object };
        currCharacterClassNum: number;
        roll: () => void;
        save: () => void;
    }

    export interface GameScope extends ng.IScope {
        d20Service: Modulus.Services.D20Service;
        Resources: Resources.Constants;
        character: Services.d20Rules.Character;
    }

    export interface CharacterSelectScope extends ng.IScope {
        Resources: Resources.Constants;
        character: Services.d20Rules.Character;
        startGame: () => void;
    }

    export enum GameState {
        Menu, // 0
        Playing, // 1
        CreateCharacter // 2
    };
}
