<%@ Page Title="" Language="C#" MasterPageFile="~/masters/chrome.master" AutoEventWireup="true" CodeBehind="scratch.aspx.cs" Inherits="shamepilesoftware_v2.Scratch.scratch" %>
<asp:Content ID="Content1" ContentPlaceHolderID="head" runat="server">
    <script src="https://ajax.googleapis.com/ajax/libs/angularjs/1.3.14/angular.min.js"></script>
    <script src="scripts/ScratchScope.js"></script>
    <script src="scripts/Scratch.js"></script>
    <script src="scripts/AppDetectionService.js"></script>
</asp:Content>
<asp:Content ID="Content2" ContentPlaceHolderID="ContentPlaceHolder1" runat="server">
    <div ng-app="Scratch">
        <div ng-controller="scratchController" class="content">
            <div>Browser is: <span ng-bind="browser"></span></div>
            <div>Version is: <span ng-bind="version"></span></div>
            <div>Platform is: <span>{{OSType}}</span></div>
            <div>Product is: <span>{{product}}</span></div>
            <div>Protocol is supported: <span>{{appInstalled}}</span></div>
            <div>Raw user agent data is: <span>{{userAgent}}</span></div>
            <div>
                Launch app
                <div>
                    <button ng-click="openApp()">Success</button>
                    <button ng-click="openAppFail()">Fail</button>
                </div>
            </div>
        </div>
    </div>
</asp:Content>
