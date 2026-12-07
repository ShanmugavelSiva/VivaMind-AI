import fitz


def extract_text_from_pdf(file_path: str) -> str:
    document = fitz.open(file_path)

    text_parts = []

    for page in document:
        text = page.get_text()

        if text:
            text_parts.append(text)

    document.close()

    return "\n".join(text_parts)