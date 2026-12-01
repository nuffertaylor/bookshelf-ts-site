import React, { useContext, useRef, useState } from "react";
import { Select } from "@mantine/core";
import { getCookie, loggedIn, onlyNumbers, sendPostRequestToServer, split_dimensions_str_into_h_w_l } from "../utils/utilities";
import { book, defaultProps, foundBook } from "../types/interfaces";
import { Loading } from "./Loading";
// @ts-ignore
import ColorThief from "colorthief"; //needed suppression for this error:   Try `npm i --save-dev @types/pioug__colorthief` if it exists or add a new declaration (.d.ts) file containing `declare module 'colorthief';`
import { Title } from "./Title";
import { ColorSchemeCtx } from "../ColorSchemeContext";
import { toast } from "react-toastify";
import { IMG_URL_PREFIX } from "../types/constants";
const SHOW_PREVIOUSLY_UPLOAD_IMAGE : boolean = false;
const MILLIMETERS_PER_INCH = 25.4;
const HEIGHT_CHANGE_THRESHOLD_INCHES = 0.01;
type HeightUnit = "in" | "mm";

// TODO: Integrate an auto spine editor, in case the spine they provide isn't properly framed, perspective shifted, or cropped. (BIG JOB)

interface uploadProps extends defaultProps{
  prefill ?: book,
  foundBook ?: foundBook,
  originCallback : Function
}
interface uploadForm {
  title:string,
  book_id:string,
  pubDate?:string,
  authorName?:string,
  genre?:string,
}
interface spinePostRequest {
  title : string,
  book_id ?: string | number,       // absent for books that only exist on Hardcover
  hardcover_book_id ?: string | number,
  authorName : string,
  dimensions : string,
  genre : string,
  pubDate : string,
  isbn : string,
  isbn13 : string,
  image : string,
  username : string,
  authtoken : string,
  domColor : string,
  upload_id ?: string,
  replace_img ?: boolean,
  keep_upload ?: boolean
}
interface spinePostResponse {
  statusCode : number, 
  body: {
    upload_id : string | string[],  // a new upload returns a one-element array, an already_uploaded response returns a string
    already_uploaded : boolean,
    fileName ?: string
  } | string
}

function parseBookHeightInches(input: string, unit: HeightUnit): number | undefined {
  const text = input.trim().replace(",", ".");
  const measurement = Number(text);
  const height = unit === "mm" ? measurement / MILLIMETERS_PER_INCH : measurement;
  if (/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text) && Number.isFinite(height) && height > 0) {
    return height;
  }
}

function displayMeasurement(inches: number, unit: HeightUnit, precision: number): number {
  const value = unit === "mm" ? inches * MILLIMETERS_PER_INCH : inches;
  return Number(value.toPrecision(precision));
}

export function Upload({widgetCallback, prefill, originCallback, foundBook} : uploadProps){
  const { colorScheme } = useContext(ColorSchemeCtx);
  
  // Books that came from a Hardcover shelf have a Hardcover id but no Goodreads id.
  const identified = foundBook ?? prefill;
  const hardcoverOnly = !!identified && !identified.book_id && !!identified.hardcover_book_id;
  let disable_title = false, disable_book_id = false, disable_author = false, disable_pubDate = false, disable_genre = false;
  let defaultFormState : uploadForm = {title:"", book_id:"", pubDate:"", authorName:"", genre:""}
  if(prefill) {
    defaultFormState = {title : prefill.title, book_id : prefill.book_id, pubDate : prefill.pubDate, authorName : prefill.author, genre : prefill.genre};
     //use !! to convert non-empty string to true
    disable_title = !!prefill.title;
    disable_book_id = !!prefill.book_id;
    disable_author = !!prefill.author;
    disable_pubDate = !!prefill.pubDate;
    disable_genre = !!prefill.genre;
  }
  if(foundBook) {
    defaultFormState = {title : foundBook.title, book_id : foundBook.book_id, pubDate : foundBook.pubDate, authorName : foundBook.author, genre : foundBook.genre};
  }

  const savedDimensions = foundBook?.dimensions;
  const savedMeasurements = typeof savedDimensions === "string"
    ? split_dimensions_str_into_h_w_l(savedDimensions)
    : undefined;
  const savedHeight = savedMeasurements?.h ?? NaN;
  const savedImage = foundBook?.fileName ? IMG_URL_PREFIX + foundBook.fileName : "";

  const [formState, setFormState] = React.useState<uploadForm>(defaultFormState);
  const [heightField, setHeightField] = useState(() => {
    const inches = Number.isFinite(savedHeight) && savedHeight > 0 ? savedHeight : undefined;
    return { text: inches === undefined ? "" : String(inches), unit: "in" as HeightUnit, inches };
  });
  const [b64Image, setB64Image] = useState(savedImage);
  const [preview, setPreview] = useState<{src: string; image: HTMLImageElement | null}>();
  const fileReader = useRef<FileReader | null>(null);
  const [dragging, setDragging] = React.useState<boolean>(false);

  const {text: heightInput, unit: heightUnit, inches: height} = heightField;
  const changeHeight = (text: string) => setHeightField({
    text, unit: heightUnit, inches: parseBookHeightInches(text, heightUnit),
  });
  const changeHeightUnit = (unit: HeightUnit) => setHeightField({
    unit, inches: height,
    text: height === undefined ? heightInput : String(displayMeasurement(height, unit, 12)),
  });

  const keepUpload = !!savedImage && b64Image === savedImage;
  const unchangedDimensions = keepUpload && height !== undefined
    && Math.abs(height - savedHeight) < HEIGHT_CHANGE_THRESHOLD_INCHES && savedMeasurements
    && Number.isFinite(savedMeasurements.w) && savedMeasurements.w > 0 ? savedDimensions : undefined;
  const image = preview?.src === b64Image ? preview.image : undefined;
  const measuredThickness = height !== undefined && image && image.naturalHeight > 0
    && image.naturalWidth <= image.naturalHeight
    ? height * (image.naturalWidth / image.naturalHeight)
    : undefined;
  const thickness = measuredThickness !== undefined && Number.isFinite(measuredThickness) && measuredThickness > 0
    ? measuredThickness
    : undefined;

  const loadImageFile = (file : File)=>{
    if(!["image/png", "image/jpg", "image/jpeg"].includes(file.type)){
      toast.info("Please select a png or jpg image.");
      return;
    }
    const FIVE_MB : number = 5242880;
    if(file.size > FIVE_MB){
      toast.info("Please select a file with a size less than 5 MB. (You can probably get this file size by running your image through a compressor or converting it to a jpg)");
      return;
    }
    const reader = new FileReader();
    fileReader.current = reader;
    reader.onloadend = function() {
      if(fileReader.current !== reader) return;
      fileReader.current = null;
      if(typeof reader.result === "string") {
        if(reader.result !== b64Image) setPreview(undefined);
        setB64Image(reader.result);
      } else {
        toast.error("something went wrong with that file upload, please try again.");
      }
    }
    reader.readAsDataURL(file);
  }
  const encodeImageFileAsURL = (event:React.ChangeEvent<HTMLInputElement>)=>{
    if(!event.target.files || event.target.files.length === 0) return;
    loadImageFile(event.target.files[0]);
  }
  // preventDefault on dragover is required, otherwise the browser navigates to the dropped file
  const handleDragOver = (event : React.DragEvent)=>{
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    setDragging(true);
  }
  const handleDragLeave = (event : React.DragEvent)=>{
    // dragleave also fires when moving onto a child element, so only clear when leaving the container
    if(event.currentTarget.contains(event.relatedTarget as Node)) return;
    setDragging(false);
  }
  const handleDrop = (event : React.DragEvent)=>{
    event.preventDefault();
    setDragging(false);
    if(event.dataTransfer.files.length === 0) {
      toast.info("Drop an image file from your computer. Images dragged from other web pages can't be used, so save the image first.");
      return;
    }
    loadImageFile(event.dataTransfer.files[0]);
  }
  const handleChange = (event : any)=>{
    setFormState((s)=>{
      type ObjectKey = keyof typeof s;
      let i = event.target.id as ObjectKey;
      s[i] = event.target.value;
      return s;
    });
  };
  const return_to_prev_page = ()=>{originCallback()};
  const submit = ()=>{
    let validInput : boolean = true;

    if(!hardcoverOnly && !onlyNumbers(formState.book_id)){
      toast.error("Invalid Goodreads book id!");
      document.getElementById("book_id")?.classList.add("bs_failed_input");
      validInput = false;
    } 
    else { document.getElementById("book_id")?.classList.remove("bs_failed_input"); }

    if(height === undefined) {
      toast.error(`Enter a positive book height in ${heightUnit === "mm" ? "millimeters" : "inches"}.`);
      document.getElementById("height")?.classList.add("bs_failed_input");
      validInput = false;
    }
    else { document.getElementById("height")?.classList.remove("bs_failed_input"); }

    if(!loggedIn()){
      toast.error("must be logged in to submit new spine");
      validInput = false;
    }

    if(!b64Image){
      toast.error("must provide a spine image to upload.");
      validInput = false;
    }

    if(!validInput || height === undefined) return;
    if(fileReader.current || (unchangedDimensions === undefined && image === undefined)) {
      toast.info("Wait for the spine image to finish loading.");
      return;
    }

    let dimensions = unchangedDimensions;
    if(dimensions === undefined) {
      if(thickness === undefined) {
        toast.error("Choose a readable, upright image cropped to the book spine.");
        return;
      }
      dimensions = `${height} x ${Math.max(height * (2 / 3), thickness)} x ${thickness}`;
    }

    let domColor = "";
    if(!keepUpload && image) {
      try {
        const colorThief = new ColorThief();
        const rgb: number[] = colorThief.getColor(image);
        domColor = "#" + rgb.map(value => value.toString(16)).join("");
      } catch {
        toast.error("Could not read the spine image. Choose another image and try again.");
        return;
      }
    }
    widgetCallback(<Loading/>);
    //TODO: don't allow the user to "Save Changes" if no changes have been made. Probably best to disable to button.
    const genSpinePostRequest = (dimensions: string) : spinePostRequest => {
      const data : spinePostRequest = {
        title : formState.title,
        authorName : formState.authorName ? formState.authorName : "",
        dimensions,
        genre : formState.genre ? formState.genre : "",
        pubDate : formState.pubDate ? formState.pubDate : "",
        isbn : prefill?.isbn ? prefill.isbn : "",
        isbn13 : prefill?.isbn13 ? prefill.isbn13 : "",
        image : b64Image,
        username : getCookie("username"),
        authtoken : getCookie("authtoken"),
        domColor : domColor
      };
      if(hardcoverOnly) data.hardcover_book_id = identified!.hardcover_book_id!;
      else data.book_id = formState.book_id;
      if(foundBook) {
        data.replace_img = true;
        data.upload_id = foundBook.upload_id;
        data.keep_upload = keepUpload;
        if(keepUpload) data.image = "empty";
      }
      return data;
    }

    const sendSpinePost = (data : spinePostRequest) => {
      sendPostRequestToServer("spine", data, (res : string) => {
        const parsed_res : spinePostResponse = JSON.parse(res);
        if(parsed_res.statusCode !== 200) {
          toast.error("something went wrong with your upload. Try again later?");
          originCallback();
          return;
        }
        if(typeof parsed_res.body === 'object' && !parsed_res.body.already_uploaded) {
          toast.success("Congrats! Your spine for " + data.title + " was successfully uploaded.");
          const new_upload_id = parsed_res.body.upload_id;
          originCallback(true, Array.isArray(new_upload_id) ? new_upload_id[0] : new_upload_id);
          return;
        }
        if(typeof parsed_res.body === 'object' && parsed_res.body.already_uploaded && parsed_res.body.fileName && parsed_res.body.upload_id) {
          const upload_id : string = Array.isArray(parsed_res.body.upload_id) ? parsed_res.body.upload_id[0] : parsed_res.body.upload_id;
          const replace_upload = () => {
            data.replace_img = true;
            data.upload_id = upload_id;
            widgetCallback(<Loading/>);
            sendSpinePost(data);
          };
          widgetCallback(
          <div>
            <Title title="Already Uploaded" backArrowOnClick={()=>{originCallback()}}/>
            {SHOW_PREVIOUSLY_UPLOAD_IMAGE && 
            <img src={IMG_URL_PREFIX.concat(parsed_res.body.fileName)} alt="uploaded_img" className="uploaded_img" id="uploaded_img" /> }
            <span>You've already uploaded a spine for this book. Would you like to replace the spine you previously uploaded?</span>
            <div className="bs_gr_id_row" style={{marginTop:"15px"}}>
              <button onClick={return_to_prev_page} className="bs_button bs_enter_button bs_gr_id_button" style={{background:"red"}}>No</button>
              <button onClick={replace_upload} className="bs_button bs_enter_button bs_gr_id_button">Yes</button>
            </div>
          </div>
          );
          return;
        }
      });
    };



    sendSpinePost(genSpinePostRequest(dimensions));
  };
    
  return(
    <div className={"upload_super_container" + (dragging ? " bs_dragging" : "")} onDragEnter={handleDragOver} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}>
      <Title title="Upload Spine" backArrowOnClick={return_to_prev_page}/>
      <div className="upload_activity">
        <div className="spine_preview">
          {!b64Image && <div className="no_img_selected" id="no_img_placeholder">?</div>}
          {b64Image && <img src={b64Image} alt="Book spine preview" className="uploaded_img" id="uploaded_img"
            onLoad={event => setPreview({src: b64Image, image: event.currentTarget})}
            onError={() => setPreview({src: b64Image, image: null})} />}
        </div>
        <div className="form_elements">
          <input id="imageInput" type="file" accept="image/png, image/jpg, image/jpeg" onChange={encodeImageFileAsURL} hidden />
          <label htmlFor="imageInput" className="bs_button" id="upload_img_override_btn">Choose File</label>
          <input className={"bs_text_input bs_text_input_".concat(colorScheme)}  id="title" type="text" placeholder="title" defaultValue={formState.title} onChange={handleChange} disabled={disable_title}/>
          <input className={"bs_text_input bs_text_input_".concat(colorScheme)}  id="book_id" type="text" placeholder="goodreads id" defaultValue={hardcoverOnly ? "Hardcover ID: " + identified!.hardcover_book_id : formState.book_id} onChange={handleChange} disabled={disable_book_id || hardcoverOnly} />
          <input className={"bs_text_input bs_text_input_".concat(colorScheme)}  id="authorName" type="text" placeholder="author's name" defaultValue={formState.authorName} onChange={handleChange} disabled={disable_author}/>
          <div className="upload_height">
            <input className={"bs_text_input bs_text_input_".concat(colorScheme)} id="height" type="text" inputMode="decimal"
              aria-label="Book height" placeholder="book height" value={heightInput}
              onChange={event => changeHeight(event.target.value)} />
            <Select
              aria-label="Height units"
              data={["in", "mm"]}
              value={heightUnit}
              onChange={unit => { if(unit === "in" || unit === "mm") changeHeightUnit(unit); }}
              allowDeselect={false}
              radius="xl"
              size="md"
            />
            {unchangedDimensions === undefined && thickness !== undefined
              && <output className="upload_spine_thickness" htmlFor="height">Estimated spine thickness {displayMeasurement(thickness, heightUnit, 3)} {heightUnit}</output>}
          </div>
          <input className={"bs_text_input bs_text_input_".concat(colorScheme)}  id="pubDate" type="text" placeholder="year published" defaultValue={formState.pubDate} onChange={handleChange} disabled={disable_pubDate}/>
          <input className={"bs_text_input bs_text_input_".concat(colorScheme)}  id="genre" type="text" placeholder="genre" defaultValue={formState.genre} onChange={handleChange} disabled={disable_genre}/>
          <button className="bs_button" type="submit" id="uploadButton" onClick={submit}>{foundBook ? "Save Changes" : "Upload"}</button>
        </div>
      </div>
    </div>
  );
}
