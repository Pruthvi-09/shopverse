const nodemailer=require('nodemailer')

const transporter=nodemailer.createTransport({
    service:'gmail',
    port:465,
    secure:true,
    auth:{
        user:'pruthvirajsankpalvip@gmail.com',
        pass:'ejwi myju fhsw lcsz'
    },
});

let sendSignUpEmail=async(to)=>{
    const info=await transporter.sendMail({
        from:'pruthvirajsankpalvip@gmail.com',
        to:to,
        subject:'successfully signup to ShopVerse..!!',
        text:'Welcome to ShopVerse. Start your shopping with full of discount...'
    })
}

module.exports=sendSignUpEmail