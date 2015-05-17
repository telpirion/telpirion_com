<%@ Page Title="Yahtzee - About" Language="C#" MasterPageFile="~/masters/chrome.master" AutoEventWireup="true" CodeBehind="About.aspx.cs" Inherits="Yahtzee_About" %>

<asp:Content ID="Content1" ContentPlaceHolderID="head" Runat="Server">
</asp:Content>
<asp:Content ID="Content2" ContentPlaceHolderID="ContentPlaceHolder1" Runat="Server">
    <nav class="game-nav">
        <p><a href="Yahtzee.aspx"><%: shamepilesoftware_v2.Constants.GlobalConstants.YahtzeeName %></a></p>
        <p><a href="About.aspx">About</a></p>
        <p>Version: 1.1. <br />Published on August 27th, 2014.</p>
    </nav>
    <div class="content-root">
        <div class="spacer"></div><z
        <h2>About <i><%: shamepilesoftware_v2.Constants.GlobalConstants.YahtzeeName %></i></h2>
	    <div>
		    <h3>Instructions</h3>
		    <p><i>Yahtzee</i> is a registered trademark of Hasbro, Inc.</p>
		    <p>To play, click the <b>Roll</b> button.</p>
		    <p>To hold a die after it's been rolled, click or tap the die. The border will turn red.</p>
            <p>To select a category to score a roll, click or tap the category. The border will turn yellow.</p>
            <p>To scrore a rolle, click the <b>Enter</b> button. After a category has been used to score a roll, its border turns green.</p>
	    </div><br />
	    <div>
		    <h3>Requirements</h3>
            <p>A Web browser. The game works best on the desktop, but can be played by touch.</p>
	    </div><br />
	    <div>
		    <h3>Basic troubleshooting</h3>
		    <p>If you encounter a problem or the game becomes unresponsive, refresh the browser.</p>
	    </div>
	    <div><br />
		    <h3>Known bugs</h3>
		    <ul>
				<li>AI for computer players not yet hooked up.</li>
		    </ul>
	    </div><br />
	    <div>
		    <h3>Version history</h3>
		    Current version: 1.1.<br/><br />

            <h4>Version 1.1</h4>
		    <div>Published 2015-03-08</div>

		    <h4>Version 1.0</h4>
		    <div>Published 2014-08-27</div>
	    </div>
    </div>
</asp:Content>