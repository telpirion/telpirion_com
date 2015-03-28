<%@ Page Title="" Language="C#" MasterPageFile="~/masters/chrome.master" AutoEventWireup="true" CodeFile="About.aspx.cs" Inherits="Modulus_About" %>

<asp:Content ID="Content1" ContentPlaceHolderID="head" Runat="Server">
</asp:Content>
<asp:Content ID="Content2" ContentPlaceHolderID="ContentPlaceHolder1" Runat="Server">
    <nav class="game-nav">
        <p><a href="Modulus.aspx"><%: GlobalConstants.ModulusName %></a></p>
        <p><a href="About.aspx">About</a></p>
        <p>Version: [Not released]<br /></p>
    </nav>
    <div class="content-root">
        <div class="spacer"></div>
        <h2>About <i><%: GlobalConstants.ModulusName %></i></h2>
	    <div>
		    <h3>Instructions</h3>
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

	    </div><br />
	    <div>
		    <h3>Version history</h3>
		    Current version: [Not released]
	    </div>
    </div>
</asp:Content>

