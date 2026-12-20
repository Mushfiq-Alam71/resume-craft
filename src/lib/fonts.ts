import interCss from '@fontsource-variable/inter/index.css?url'
import poppins300 from '@fontsource/poppins/300.css?url'
import poppins400 from '@fontsource/poppins/400.css?url'
import poppins500 from '@fontsource/poppins/500.css?url'
import poppins600 from '@fontsource/poppins/600.css?url'
import poppins700 from '@fontsource/poppins/700.css?url'
import montserratCss from '@fontsource-variable/montserrat/index.css?url'
import arimoCss from '@fontsource-variable/arimo/index.css?url'
import sourceSerif400 from '@fontsource/source-serif-4/400.css?url'
import sourceSerif600 from '@fontsource/source-serif-4/600.css?url'
import sourceSerif700 from '@fontsource/source-serif-4/700.css?url'
import jetbrains400 from '@fontsource/jetbrains-mono/400.css?url'
import jetbrains700 from '@fontsource/jetbrains-mono/700.css?url'

/**
 * The resume is rendered inside an iframe, which is a separate document and
 * therefore needs its own @font-face declarations. These URLs point at the
 * Vite-managed CSS assets so print output matches the on-screen preview exactly.
 */
export const RESUME_FONT_HREFS = [
  interCss,
  poppins300,
  poppins400,
  poppins500,
  poppins600,
  poppins700,
  montserratCss,
  arimoCss,
  sourceSerif400,
  sourceSerif600,
  sourceSerif700,
  jetbrains400,
  jetbrains700,
]
