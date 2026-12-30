const editor = document.querySelector("#post-body");
const formats = {
  bold: ["**","**","bold text"],
  italic: ["*","*","italic text"],
  heading: ["\n## ","\n","Heading"],
  list: ["\n- ","\n","List item"],
  quote: ["\n> ","\n","Quote"],
  code: ["\n```\n","\n```\n","Code"],
  link: ["[","](https://example.com)","Link text"],
  image: ["![","](/media/PASTE-IMAGE-ID)","Image description"]
};
document.querySelectorAll("[data-format]").forEach(button => button.addEventListener("click", () => {
  if (!editor) return;
  const format = formats[button.dataset.format];
  if (!format) return;
  const start = editor.selectionStart;
  const end = editor.selectionEnd;
  const selected = editor.value.slice(start,end) || format[2];
  const replacement = format[0] + selected + format[1];
  if (editor.value.length - (end - start) + replacement.length > editor.maxLength) return;
  editor.setRangeText(replacement,start,end,"end");
  editor.focus();
  editor.setSelectionRange(start+format[0].length,start+format[0].length+selected.length);
}));
document.querySelectorAll("form").forEach(form => form.addEventListener("submit", event => {
  const message = event.submitter?.dataset.confirm;
  if (message && !window.confirm(message)) event.preventDefault();
}));
