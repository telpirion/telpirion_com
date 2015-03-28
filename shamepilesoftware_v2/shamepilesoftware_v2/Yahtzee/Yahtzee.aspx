<%@ Page Title="Yahtzee" Language="C#" MasterPageFile="~/masters/chrome.master" AutoEventWireup="true" CodeFile="Yahtzee.aspx.cs" Inherits="Yahtzee_Yahtzee" %>

<asp:Content ID="Content1" ContentPlaceHolderID="head" Runat="Server">
    <link href="Styles/game.css" rel="stylesheet" />
    
    <script src="Scripts/robot.js"></script>
    <script src="Scripts/utilities.js"></script>
    <script src="Scripts/game.js"></script>
    <script src="Scripts/ui-controllers.js"></script>
    <script src="Scripts/main.js"></script>  
</asp:Content>
<asp:Content ID="Content2" ContentPlaceHolderID="ContentPlaceHolder1" Runat="Server">
    <nav class="game-nav">
        <p><a href="Yahtzee.aspx"><%: GlobalConstants.YahtzeeName %></a></p>
        <p><a href="About.aspx">About</a></p>
        <p>Version: 1.1. <br />Published on August 27th, 2014.</p>
    </nav>
    <div class="content-root">
        <!-- 
            Yahtzee emulator
            Version 1.0
            Eric Schmidt
            Yahtzee is TM by Hasbro, Inc.    
        -->
        <div class="spacer"></div>
        <div class="game-frame">
            <div class="categories">
                <div class="cat-upper">
                    <img class="cat borderBlack Ones" src="Assets/Die_1.png" />
                    <img class="cat borderBlack Twos" src="Assets/Die_2.png" />
                    <img class="cat borderBlack Threes" src="Assets/Die_3.png" />
                    <img class="cat borderBlack Fours" src="Assets/Die_4.png" />
                    <img class="cat borderBlack Fives" src="Assets/Die_5.png" />
                    <img class="cat borderBlack Sixes" src="Assets/Die_6.png" />
                </div>
                <div class="cat-lower">
                    <div class="cat borderBlack ThreeKind"><span>Three of a Kind</span></div>
                    <div class="cat borderBlack FourKind"><span>Four of a Kind</span></div>
                    <div class="cat borderBlack Small"><span>Small Straight</span></div>
                    <div class="cat borderBlack Large"><span>Large Straight</span></div>
                    <div class="cat borderBlack FullHouse"><span>Full House</span></div>
                    <div class="cat borderBlack Chance"><span>Chance</span></div>
                </div>
                <div class="yahtzee">
                    <div class="cat borderBlack Yahtzee">Yahtzee!</div>
                </div>
            </div>
            <div class="scoring">
                Score<br /><br />
                <div class="score">
                        Your score: 0<br />
                        Player 2: 0<br />
                        Player 3: 0<br />
                        Player 4: 0<br />
                </div><br />
                <div class="bonus">Bonus achieved!</div><br />
                <div class="game-over">Game over</div>
                <div class="output"></div>
            </div>
            <div class="dice">
                <img class="die borderBlack A" src="Assets/Die_1.png" />
                <img class="die borderBlack B" src="Assets/Die_1.png" />
                <img class="die borderBlack C" src="Assets/Die_1.png" />
                <img class="die borderBlack D" src="Assets/Die_1.png" />
                <img class="die borderBlack E" src="Assets/Die_1.png" />
            </div>
            <div class="controls">
                <button id="reset">Reset</button>
                <button id="enter">Enter</button>
                <button id="roll">Roll</button>
            </div>
        </div>
    </div>
</asp:Content>

