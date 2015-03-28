<%@ Page Title="" Language="C#" MasterPageFile="~/masters/chrome.master" AutoEventWireup="true" CodeFile="Modulus.aspx.cs" Inherits="Modulus_Modulus" %>

<asp:Content ID="Content1" ContentPlaceHolderID="head" Runat="Server">
    <script src="scripts/Modulus.js"></script>
    <script src="https://ajax.googleapis.com/ajax/libs/angularjs/1.3.14/angular.min.js"></script>
</asp:Content>
<asp:Content ID="Content2" ContentPlaceHolderID="ContentPlaceHolder1" Runat="Server">
    <nav class="game-nav">
        <p><a href="Modulus.aspx"><%: GlobalConstants.ModulusName %></a></p>
        <p><a href="About.aspx">About</a></p>
        <p>Version:<br /> [Not released]</p>
    </nav>
    <div class="content-root">
        <div class="spacer"></div>
        [Coming soon! Game under development.]
    </div>
</asp:Content>

