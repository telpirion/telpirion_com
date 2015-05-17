<%@ Page Title="" Language="C#" MasterPageFile="~/masters/chrome.master" AutoEventWireup="true" CodeBehind="About.aspx.cs" Inherits="Modulus_About" %>

<asp:Content ID="Content1" ContentPlaceHolderID="head" Runat="Server">
</asp:Content>
<asp:Content ID="Content2" ContentPlaceHolderID="ContentPlaceHolder1" Runat="Server">
    <nav class="game-nav">
        <p><a href="Modulus.aspx"><%: shamepilesoftware_v2.Constants.GlobalConstants.ModulusName %></a></p>
        <p><a href="About.aspx">About</a></p>
        <p>Version:<br /><%: shamepilesoftware_v2.Constants.GlobalConstants.ModulusVersion %></p>
    </nav>
    <div class="content-root">
        <div class="spacer"></div>
        <h2>About <i><%: shamepilesoftware_v2.Constants.GlobalConstants.ModulusName %></i></h2>
	    <div>
		    <h3>Instructions</h3>
            <p>
                This game uses the <b>d20 System</b> distributed by Wizards of the Coast,Inc. under the Open Gaming License 1.0a.
                You can read more about the Modern System Reference Document on the Wizards of the Coast on their <a href="http://www.wizards.com/default.asp?x=d20/article/msrd">Web site</a>.
                Wizards of the Coast, Inc is not affiliated with nor a sponsor of Shamepile Software. (We simply use their gaming system because it's awesome!)
            </p>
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
		    Current version: <%: shamepilesoftware_v2.Constants.GlobalConstants.ModulusVersion %>
	    </div>
    </div>
</asp:Content>

