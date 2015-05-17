<%@ Page Title="" Language="C#" MasterPageFile="~/masters/chrome.master" AutoEventWireup="true" CodeBehind="Modulus.aspx.cs" Inherits="Modulus_Modulus" %>

<asp:Content ID="Content1" ContentPlaceHolderID="head" Runat="Server">
    <script src="https://ajax.googleapis.com/ajax/libs/angularjs/1.3.14/angular.min.js"></script>
    <script src="https://ajax.googleapis.com/ajax/libs/angularjs/1.3.14/angular-route.js"></script>
    
    <script src="scripts/ModulusTypes.js"></script>
    <script src="scripts/Modulus.js"></script>
    <script src="scripts/ModulusResources.js"></script>
    <script src="scripts/ModulusServices.js"></script>
    <link href="styles/Modulus.css" rel="stylesheet" />
</asp:Content>
<asp:Content ID="Content2" ContentPlaceHolderID="ContentPlaceHolder1" Runat="Server">
    <nav class="game-nav">
        <p><a href="Modulus.aspx"><%: shamepilesoftware_v2.Constants.GlobalConstants.ModulusName %></a></p>
        <p><a href="About.aspx">About</a></p>
        <p>Version:<br /><%: shamepilesoftware_v2.Constants.GlobalConstants.ModulusVersion %></p>
    </nav>
    <div class="content-root">
        <div class="spacer"></div>
        <div ng-app="Modulus">
            <div ng-controller="modulusController as main" class="modulus">
                <ng-view></ng-view>
            </div>
        </div>
    </div>
</asp:Content>

