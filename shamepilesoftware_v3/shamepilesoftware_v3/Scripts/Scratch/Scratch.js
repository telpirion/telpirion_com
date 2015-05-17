///<reference path="../../Scripts/typings/angularjs/angular.d.ts" />
///<reference path="ScratchScope.ts" />
var Scratch;
(function (Scratch) {
    var app = angular.module("Scratch", []);
    app.factory("AppDetectionService", ["$rootScope", "$q", function ($rootScope, $q) {
        // Get the user's device.
        var getDevice = function () {
            var platform = navigator.platform.toLowerCase();
            var appProtocol;
            var osType;
            var platformMatch = /(win32)/.exec(platform) || /(iphone|ipad)/.exec(platform);
            if (platformMatch[0] === "win32") {
                appProtocol = "ms-windows-store://";
                osType = 0 /* Windows */;
            }
            else if (platformMatch[0] !== undefined) {
                appProtocol = "maps://";
                osType = 1 /* iOS */;
            }
            else {
                osType = 5 /* Unknown */;
            }
            return osType;
        };
        // Get the browser.
        var getBrowser = function (deviceType) {
            var ua = navigator.userAgent.toLowerCase();
            var match = /(chrome)[ \/]([\w.]+)/.exec(ua) || /(webkit)[ \/]([\w.]+)/.exec(ua) || /(opera)(?:.*version|)[ \/]([\w.]+)/.exec(ua) || /(trident)/.exec(ua) || ua.indexOf("compatible") < 0 && /(mozilla)(?:.*? rv:([\w.]+)|)/.exec(ua) || [];
            var browser = match[1];
            var version = match[2];
            var browserType;
            if (browser === "trident") {
                browserType = 1 /* IE */;
            }
            else if (browser.indexOf("chrome") > -1) {
                browserType = 0 /* Chrome */;
            }
            else if (browser.indexOf("mozilla") > -1) {
                browserType = 2 /* Firefox */;
            }
            else if (browser.indexOf("webkit") > -1) {
                browserType = 3 /* Safari */;
            }
            else {
                browserType = 5 /* Unknown */;
            }
        };
        var isAppInstalled = function () {
            var deferred = $q.defer();
            var deviceType = getDevice();
            var browserType = getBrowser(deviceType);
            deferred.resolve(true);
            return deferred.promise;
        };
        return {
            isAppInstalled: isAppInstalled
        };
    }]);
    var scratchController = app.controller("scratchController", ["$scope", "AppDetectionService", "$rootScope", "$q", function ($scope, AppDetectionService, $rootScope, $q) {
        $scope.appInstalled = "don't know";
        $scope.userAgent = navigator.userAgent.toLowerCase();
        $scope.platform = navigator.platform.toLowerCase();
        $scope.product = navigator.product;
        // Get the browser.
        var ua = $scope.userAgent.toLowerCase();
        var match = /(chrome)[ \/]([\w.]+)/.exec(ua) || /(webkit)[ \/]([\w.]+)/.exec(ua) || /(opera)(?:.*version|)[ \/]([\w.]+)/.exec(ua) || /(trident)/.exec(ua) || ua.indexOf("compatible") < 0 && /(mozilla)(?:.*? rv:([\w.]+)|)/.exec(ua) || [];
        $scope.browser = match[1];
        $scope.version = match[2];
        $scope.openAppStore = function (deviceType) {
            $scope.appInstalled = "Nope.";
            switch (deviceType) {
                case 1 /* iOS */:
                    window.open("http://www.apple.com/itunes/", "", "menubar=yes,resizable=yes,width=500,height=500");
                    break;
                default:
                    window.open("http://windows.microsoft.com/is-is/windows-8/apps", "", "menubar=yes,resizable=yes,width=1000,height=1000");
                    break;
            }
        };
        $scope.openApp = function () {
            var promise = AppDetectionService.isAppInstalled();
            promise.then(function (isInstalled) {
                if (isInstalled) {
                    window.location.href = $scope.appProtocol;
                }
            });
        };
        $scope.openAppFail = function () {
        };
    }]);
})(Scratch || (Scratch = {}));
//# sourceMappingURL=Scratch.js.map