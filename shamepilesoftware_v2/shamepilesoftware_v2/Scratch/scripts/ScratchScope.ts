interface ScratchScope extends ng.IScope {
    browser: string;
    version: string;
    platform: string;
    product: string;
    userAgent: string;
    OSType: OSType;
    browserType: BrowserType;
    appProtocol: string;
    appInstalled: string;
    openAppStore: (deviceType: OSType) => void;
    openApp: (deviceType: OSType) => void;
    openAppFail: (deviceType: OSType) => void;
}

enum OSType {
    Windows,
    iOS,
    OSX,
    Android,
    Blackberry,
    Unknown
}

enum BrowserType {
    Chrome,
    IE,
    Firefox,
    Safari,
    Opera,
    Unknown
}
