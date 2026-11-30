import { useContext } from "react";
import nextId from "react-id-generator";
import { ColorSchemeCtx } from "../ColorSchemeContext";
import { Faq, FaqItem } from "./Faq";
import { Title } from "./Title";

// TODO: Update FAQ items now that goodreads RSS feed doesn't work. There are a couple irrelevant sections (goodreads ID, goodreads book id), and others that need updates.
// TODO: Add section explaining contributing for hardcover

interface HowToProps{ openItem ?: string }
export function HowTo({ openItem } : HowToProps){
  const { colorScheme } = useContext(ColorSchemeCtx);
  const faq_items : FaqItem[] = [
    {
      value: "make_shelf",
      control: "How do I make a virtual bookshelf?",
      panel: (
      <div key={nextId()}>
        <p>To use this site, you'll need to have a Goodreads account. If you don't have on yet, <a href="https://www.goodreads.com/user/sign_up" className={"a_".concat(colorScheme)}>you can register for one here.</a></p>
        <p>In your Goodreads account, make a new shelf with whatever name you want. You can do this from any Goodreads book page, or from any other shelf page.</p>
        <img className="bs_faq_img" src="https://i.imgur.com/wLkjkui.png" alt="add shelf from book page" style={{marginBottom:"1vw"}}/>
        <img className="bs_faq_img" src="https://i.imgur.com/5Kb8dGc.png" alt="add shelf from shelf page"/>
        <p>Add all the books you want to be displayed on your virtual bookshelf to that Goodreads shelf.</p>
        <p className={"a_ a_".concat(colorScheme)} onClick={()=>{document.getElementById("create")?.click()}}>Go to the Create tab</p>
        <p>Goodreads no longer lets other sites read your shelves directly, so you'll give My Bookshelf a copy of your library instead. First, download your library from Goodreads as a CSV file. The next FAQ item, "How do I get my Goodreads CSV?", walks you through it.</p>
        <p>Here, click "Choose CSV" and select the file you downloaded. The site lists every shelf in your library, so pick the one you made and click "Load Shelf".</p>
        <p>Now you'll be provided the option to sort your books, or to upload spine images for books on shelf that aren't in the system yet. That's a different objective, so for now, just click the sort button.</p>
        <p>Here you're given some sort options. There's a bunch of options, like sorting by author last name, or alphabetically. Pick the one you want. If none of those options are to your liking, click "Sort Manually" and you can drag and drop the books in a list until they're in the order you want. Once you've selected something, click "Generate."</p>
        <p>Once the website has finished creating your virtual bookshelf, it will show you the image it created. You can now either download it, and/or, if you've registered an account, save that bookshelf to your profile for later access.</p>
      </div>
      )
    },
    {
      value: "goodreads_csv",
      control: "How do I get my Goodreads CSV?",
      panel: (
        <div key={nextId()}>
          <p>Goodreads lets you download your whole library as a CSV file. My Bookshelf reads that file to find the books on each of your shelves. The file stays on your computer until you upload it on the Create tab, and the site doesn't store it.</p>
          <ol>
            <li>Log in to Goodreads on a computer. (The export isn't available in the mobile app, but it works in a mobile browser's desktop view.)</li>
            <li>Go to <a href="https://www.goodreads.com/review/import" className={"a_".concat(colorScheme)}>goodreads.com/review/import</a>. You can also get there by clicking "My Books", then "Import and export" in the left sidebar.</li>
            <li>Click "Export Library". Goodreads takes a moment to prepare the file, and larger libraries take longer.</li>
            <li>When it's ready, a link appears under the button that says "Your export from" followed by a date. Click it to download the file, which is called goodreads_library_export.csv.</li>
            <li><span className={"a_ a_".concat(colorScheme)} onClick={()=>{document.getElementById("create")?.click()}}>Go to the Create tab</span>, click "Choose CSV", and select that file.</li>
          </ol>
          <p>Goodreads only includes shelves that have books on them. If your shelf is missing from the list, check that you've added at least one book to it, then export again. The export reflects your library at the moment you download it, so re-export whenever you've added books you want to see.</p>
        </div>
      )
    },
    {
      value: "hardcover",
      control: "How do I use Hardcover with My Bookshelf?",
      panel: (
        <div key={nextId()}>
          <p><a href="https://hardcover.app" className={"a_".concat(colorScheme)}>Hardcover</a> is a book tracking site. If you use it, you can sign in to My Bookshelf with your Hardcover account and build shelves straight from your Hardcover lists, with no CSV file needed.</p>
          <p>To get started, <strong>sign in with Hardcover</strong>:</p>
          <ol>
            <li><span className={"a_ a_".concat(colorScheme)} onClick={()=>{document.getElementById("login")?.click()}}>Go to the Login tab</span> and click "Sign in with Hardcover".</li>
            <li>Hardcover asks whether to let My Bookshelf read your library. Approve it, and you'll be sent back here already signed in. If it's your first time, a My Bookshelf account is created for you, named after your Hardcover username.</li>
          </ol>
          <p>If you <strong>already have a My Bookshelf account</strong>, don't sign in with Hardcover from the login page, because that creates a second, empty account. Log in with your username and password first, then open your Profile and click "Link Hardcover". From then on your spine uploads and shelves stay on the one account.</p>
          <p>To <strong>make a shelf from a Hardcover list</strong>, go to the Create tab and choose "Hardcover". Pick one of your lists (your Read, Want to Read and other status shelves are included, along with your custom lists) and click "Load List". After that it works like any other shelf.</p>
          <p>My Bookshelf only reads your library while you're building a shelf and doesn't keep a copy of it. Logging out also disconnects Hardcover; you can reconnect from the Create tab or your Profile. You can also revoke access any time from your Hardcover account settings.</p>
        </div>
      )
    },
    {
      value: "goodreads_user_id",
      control: "Where do I find my goodreads user id?",
      panel: (
        <div key={nextId()}>
          <p>Every Goodreads user has a numeric User ID. You can find this by going to your (or any other user's) profile page. Your Goodreads User ID will be contained in the URL.</p>
          <img className="bs_faq_img" src="https://i.imgur.com/UI9CyEY.png" alt="goodreads_profile_url"/>
          <p>You can see my goodreads profile URL is <a href="https://www.goodreads.com/user/show/119763485-jonas" className={"a_".concat(colorScheme)}>https://www.goodreads.com/user/show/119763485-jonas</a>. Therefore, my User ID would be 119763485. The bookshelf website needs this ID to pull shelf information from your account.</p>
          <p>If you're on mobile, the same URL can be found relatively easily. Navigate to your profile page in the app. Then click the “share” icon.</p>
          <p>Then just click “Copy”, and your profile URL will be copied to the clipboard.</p>
          <img className="bs_faq_img" src="https://i.imgur.com/bE1GJiN.jpg" alt="goodreads_profile_mobile"/>
          <p>The bookshelf website is generally smart enough to parse out your Goodreads ID if you just paste your profile URL in, but it's guaranteed to work if you paste in your numeric ID.</p>
          <p>Fun fact, the first Goodreads user, found at <a href="https://www.goodreads.com/user/show/1" className={"a_".concat(colorScheme)}>https://www.goodreads.com/user/show/1</a>, is Otis Chandler, the creator of Goodreads. Makes sense.</p>
			</div>
      )
    },
    {
      value: "goodreads_book_id",
      control: "Where do I find a goodreads book id?",
      panel: (
        <div key={nextId()}>
				  <p>Every edition of every book has a unique numeric Book ID. You can find this by going to the page of the specific edition you're looking for. The Book ID will be contained in the URL.</p>
          <img className="bs_faq_img" src="https://i.imgur.com/LKcdcca.png" alt="where the bookid is in the url"/>
          <p>You no longer need a Goodreads book id to contribute a spine, since contributing now uses a Hardcover search.</p>
          <p>You can also find this ID on the mobile app. Just go to the book edition you want, click the “share” icon, and click copy. This will copy the URL to your clipboard. You can then paste it somewhere and extract that numeric book id. Or, if you're using the bookshelf website, just paste that url directly.</p>
          <p>Fun fact: The book with the lowest Book ID on Goodreads (1, it is 1 not 0 indexed) is <a href="https://www.goodreads.com/book/show/1" className={"a_".concat(colorScheme)}>Harry Potter #6</a>. This seems to imply that this specific book was the first one added to the service. If you keep going up 1-7, you'll find the rest of the Harry Potter series, in a seemingly random order. So at its roots, Goodreads was created by and for Harry Potter fans. Or perhaps they were just using one of the most popular series of all time to start with, who knows? 🤔</p>
			</div>
      )
    },
    {
      value: "contribute_spines",
      control: "How do I contribute book spines?",
      panel: (
        <div>
          <ol>
            <li>Login to or Create a My Bookshelf Account</li>
            <li><span className={"a_ a_".concat(colorScheme)} onClick={()=>document.getElementById("contribute")?.click()}>Click on the “Contribute” tab</span></li>
            <li>Sign in with a Hardcover account, or link Hardcover from your profile. Contributing searches Hardcover's catalog.</li>
            <li>Type the book's title into the search box. Results appear when you pause typing (press Enter to search right away). If there are too many results, add more of the title or the author.</li>
            <li>Click the book (and the matching edition) you want to upload a spine for. Books you've already uploaded a spine for are tagged.</li>
            <li>Most of the data should be filled out on this page, including the title, author, and publication date. Fill in any missing information and enter the book’s height in inches or millimeters.</li>
            <li>Click “Choose File” and select an upright png or jpg cropped closely to the spine. The site uses the image’s proportions to estimate the spine thickness. The site restricts the maximum file size to 5mb, so if your image is too big, use a website like <a href="https://tinypng.com" className={"a_".concat(colorScheme)}>tinypng.com</a> to compress it.</li>
            <li>Click “Upload”. The website will notify you if anything is wrong with your data, or if the upload fails. If everything works as expected, you will be notified that the upload was successful, and the website will return you to where you were last.</li>
          </ol>
          <p>If you’re trying to create a virtual bookshelf and some spines are missing, you can also upload them on that page. The website will tell you how many spines are missing, from there click “Upload Missing Spines”. This will show all the missing books in alphabetical order. If you click “Upload” here, it will jump automatically to the form that shows the book's details above and you can repeat the same process. I found this method was faster than searching for each individual book, if I already had images for spines on a given shelf.</p>
          <p>For every book spine you upload, your tally on the site leaderboard will go up.</p>
			  </div>
      )
    },
    {
      value: "edit_spines",
      control: "How do you edit spine images?",
      panel: (
        <div>
				  <p>Unfortunately, getting spine images we can actually use requires a little bit of editing. Feel free to use an image editor of your choice, but I use GIMP, it’s a great tool, and you can <a className={"a_".concat(colorScheme)} href="https://www.gimp.org/downloads/">download it for free here.</a></p>
          <ol>
            <li>Snap a picture of the spine you want to upload. Try and get it as centered and straight as possible, as it makes editing easier.
              <img className="bs_faq_img" src="https://i.imgur.com/69C4ThD.jpg" alt="original unedited"/>
            </li>
            <li>Open the image in GIMP (either right click and open with, or drag and drop the image into GIMP)</li>
            <li>Press “F” and click on the four corners of the book spine until you’ve made a rectangle.
              <img className="bs_faq_img" src="https://i.imgur.com/HA4k1RN.gif" alt="select book spine corners in gimp"/>
            </li>
            <li>Press “ctrl+x”, “ctrl+v” to cut the selected spine and repaste it.</li>
            <li>In the right hand corner of GIMP, click the leftmost icon to paste the spine onto a new layer.
              <img className="bs_faq_img" src="https://i.imgur.com/eZ9REcC.jpg" alt="paste new layer"/>
            </li>
            <li>You should now see two layers on the bottom right section, one containing your spine, and one containing the background. Right click on the background one and click “Delete Layer”
              <img className="bs_faq_img" src="https://i.imgur.com/bw4JnKq.png" alt="delete background layer"/>
            </li>
            <li>Now your spine is swimming in a sea of opacity. Go to the menu bar, click “Image”, then click “Fit Canvas to Layers.”
              <img className="bs_faq_img" src="https://i.imgur.com/CEMLAyz.png" alt="fit canvas to layers"/>
            </li>
            <li>It should be looking pretty good now, but we aren’t quite done. If you zoom in on the image (press “Z” and click on the area you want to zoom in on), you’ll notice the book spine isn’t completely rectangular. This is a perspective issue and we can fix it!</li>
            <li>Zoom in on each corner of the image. If you notice opacity there (shown by a grid), adjust the perspective. To do this, press “Shift+P” to open the perspective tool. Now you can drag the corner to adjust the image until it looks right. Repeat this for every corner/edge until there’s no opacity, and the spine looks straight. (Note: Just like zooming in, you can zoom out by pressing the minus key “-” and clicking anywhere)
              <img className="bs_faq_img" src="https://i.imgur.com/4JiTdde.gif" alt="adjust perspective"/>
            </li>
            <li>And we’re almost done! Now we need to export the image. Press “ctrl+shift+e” to open the export menu.</li>
            <li>From here, type in any name for your image (usually I name it the title of the book), and change the file extension to be .jpg. Doing this will ensure the file is compressed to a reasonable size when used on the site. You can also do png, but it might be too big (the my bookshelf site accepts a max filesize of 5mb). You have to do jpg/png though, the site will reject other file types, like HEIC. Once you’ve done this, click export.
              <img className="bs_faq_img" src="https://i.imgur.com/OGnZuON.png" alt="export your edit"/>
            </li>
            <li>Another menu will pop up, and here you can adjust some of the metadata or quality of the image. Normally you can just leave it at the default “90,” but if you’re struggling to make your image file size small enough, you can set that number to be smaller. Click “Export” again, and we’re done!
              <img className="bs_faq_img" src="https://i.imgur.com/QxnPF1q.png" alt="export settings"/>
            </li>
            <li>You now have a spine image ready to upload to MyBookshelf!</li>
          </ol>
         <div style={{display: "flex", justifyContent: "center"}}>
          <img className="bs_faq_img" src="https://i.imgur.com/ngys0Ib.jpg" style={{width:"50px"}} alt="finished_spine"/>
        </div>

			</div>
      )
    },
    {
      value: "find_dimensions",
      control: "Where can I find my book’s height?",
      panel: (
        <div key={nextId()}>
          <p>If you have the book, measure the spine from top to bottom. You can enter the height in inches or millimeters.</p>
          <p>Otherwise, search for the book’s ISBN to find the exact edition and look for its dimensions in the product details. For a listing that gives “6 x 0.7 x 9 inches,” enter “9” and choose “in.”</p>
			  </div>
      )
    }
  ];
  return(
    <div>
      <Title title={"How to Use My Bookshelf"} includeArrow={false} includeBottomLine={false}/>
      <Faq items={faq_items} defaultValue={openItem}/>
    </div>
  );
}
