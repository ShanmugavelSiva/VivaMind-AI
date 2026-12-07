from pptx import Presentation


def extract_text_from_pptx(file_path: str) -> str:
    presentation = Presentation(file_path)

    slides_text = []

    for slide_number, slide in enumerate(
        presentation.slides,
        start=1
    ):
        slide_parts = []

        for shape in slide.shapes:

            # Normal text boxes / placeholders
            if hasattr(shape, "text") and shape.text:
                text = shape.text.strip()

                if text:
                    slide_parts.append(text)

            # Tables
            if getattr(shape, "has_table", False):

                for row in shape.table.rows:

                    cells = []

                    for cell in row.cells:
                        cell_text = cell.text.strip()

                        if cell_text:
                            cells.append(cell_text)

                    if cells:
                        slide_parts.append(
                            " | ".join(cells)
                        )

        if slide_parts:
            slides_text.append(
                f"[Slide {slide_number}]\n"
                + "\n".join(slide_parts)
            )

    return "\n\n".join(slides_text)