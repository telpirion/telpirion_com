<%@ Page Title="ShamePile Software - Home" 
    Language="C#" MasterPageFile="~/masters/chrome.master" 
    AutoEventWireup="true" CodeBehind="Default.aspx.cs" Inherits="_Default" %>

<asp:Content ID="Content1" ContentPlaceHolderID="head" Runat="Server">
    <script src="shamepile/Scripts/home.js"></script>
    <link rel="stylesheet" href="shamepile/Styles/home.css" />
</asp:Content>
<asp:Content ID="Content2" ContentPlaceHolderID="ContentPlaceHolder1" Runat="Server">
    <div id="layout">
        <div class="game-list-template" 
            data-win-control="WinJS.Binding.Template">
            <div class="game-list-item">
                <h3 data-win-bind="textContent: title"></h3>
                <p><a data-win-bind="href: aboutURL" >About</a></p>
            </div>
        </div>
        <div class="game-list">

        </div>
    </div>
</asp:Content>

