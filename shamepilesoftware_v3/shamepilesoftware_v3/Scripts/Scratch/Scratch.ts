///<reference path="../../Scripts/typings/angularjs/angular.d.ts" />
///<reference path="ScratchScope.ts" />
module Scratch {
    var app = angular.module("Scratch", []);

    app.factory("AppDetectionService", ["$rootScope", "$q",
        ($rootScope: ng.IRootScopeService, $q: ng.IQService) => {

            // Get the user's device.
            var getDevice: Function = () => {
                var platform : string = navigator.platform.toLowerCase();
                var appProtocol: string;
                var osType: OSType;

                var platformMatch = /(win32)/.exec(platform) ||
                    /(iphone|ipad)/.exec(platform);

                if (platformMatch[0] === "win32") {
                    appProtocol = "ms-windows-store://";
                    osType = OSType.Windows;
                } else if (platformMatch[0] !== undefined) {
                    appProtocol = "maps://";
                    osType = OSType.iOS;
                } else {
                    osType = OSType.Unknown;
                }
                return osType;
            }

            // Get the browser.
            var getBrowser : Function = (deviceType : OSType) => {

                var ua: string = navigator.userAgent.toLowerCase();
                var match = /(chrome)[ \/]([\w.]+)/.exec(ua)
                    || /(webkit)[ \/]([\w.]+)/.exec(ua)
                    || /(opera)(?:.*version|)[ \/]([\w.]+)/.exec(ua)
                    || /(trident)/.exec(ua)
                    || ua.indexOf("compatible") < 0 && /(mozilla)(?:.*? rv:([\w.]+)|)/.exec(ua)
                    || [];

                var browser : string = match[1];
                var version : string = match[2];

                var browserType: BrowserType;
                if (browser === "trident") {
                    browserType = BrowserType.IE;
                } else if (browser.indexOf("chrome") > -1) {
                    browserType = BrowserType.Chrome;
                } else if (browser.indexOf("mozilla") > -1) {
                    browserType = BrowserType.Firefox;
                } else if (browser.indexOf("webkit") > -1) {
                    browserType = BrowserType.Safari;
                } else {
                    browserType = BrowserType.Unknown;
                }
            }

            var isAppInstalled: Function = () => {
                var deferred = $q.defer<boolean>();
                var deviceType: OSType = getDevice();
                var browserType: BrowserType = getBrowser(deviceType);

                deferred.resolve(true);

                return deferred.promise;
            }

        return {
            isAppInstalled: isAppInstalled
        };
    }]);

    var scratchController: ng.IModule = app.controller("scratchController", ["$scope", "AppDetectionService", "$rootScope", "$q",
        ($scope: ScratchScope, AppDetectionService: any, $rootScope: ng.IRootScopeService, $q: ng.IQService) => {
            $scope.appInstalled = "don't know";
            $scope.userAgent = navigator.userAgent.toLowerCase();
            $scope.platform = navigator.platform.toLowerCase();
            $scope.product = navigator.product;

            // Get the browser.
            var ua: string = $scope.userAgent.toLowerCase();
            var match = /(chrome)[ \/]([\w.]+)/.exec(ua)
                || /(webkit)[ \/]([\w.]+)/.exec(ua)
                || /(opera)(?:.*version|)[ \/]([\w.]+)/.exec(ua)
                || /(trident)/.exec(ua)
                || ua.indexOf("compatible") < 0 && /(mozilla)(?:.*? rv:([\w.]+)|)/.exec(ua)
                || [];

            $scope.browser = match[1];
            $scope.version = match[2];

            $scope.openAppStore = (deviceType: OSType) => {
                $scope.appInstalled = "Nope.";
                switch (deviceType) {
                    case OSType.iOS:
                        window.open("http://www.apple.com/itunes/", "", "menubar=yes,resizable=yes,width=500,height=500");
                        break;
                    default:
                        window.open("http://windows.microsoft.com/is-is/windows-8/apps", "", "menubar=yes,resizable=yes,width=1000,height=1000");
                        break;
                }
            };

            $scope.openApp = () => {
                var promise: ng.IPromise<boolean> = AppDetectionService.isAppInstalled();

                promise.then((isInstalled: boolean) => {
                    if (isInstalled) {
                        window.location.href = $scope.appProtocol;
                    }
                })
            };

            $scope.openAppFail = () => {

            };

        }]);
}
