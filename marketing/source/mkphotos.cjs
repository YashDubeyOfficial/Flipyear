const fs=require('fs');fs.writeFileSync('/root/w/site/photos.js','window.PHOTO_FILES='+JSON.stringify(fs.readdirSync('/root/w/site/photos').sort()))
