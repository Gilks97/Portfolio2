// Initialize EmailJS
emailjs.init("8NF2GBp8iPbilVo5T");

document.addEventListener("DOMContentLoaded", () => {
  const contactForm = document.getElementById("contact-form");

  if (contactForm) {
    contactForm.addEventListener("submit", function (e) {
      e.preventDefault();

      const status = document.getElementById("form-status");
      status.textContent = "Sending...";
      status.className = "text-blue-400 text-sm mt-3";

      emailjs
        .send("service_dnjuer3", "template_jpqheni", {
          from_name: document.getElementById("name").value,
          from_email: document.getElementById("email").value,
          message: document.getElementById("message").value,
        })
        .then(
          () => {
            status.textContent = "✅ Message sent successfully!";
            status.className = "text-green-400 text-sm mt-3";
            contactForm.reset();

            setTimeout(() => (status.textContent = ""), 5000);
          },
          (error) => {
            status.textContent = "❌ Failed to send message. Please use the email.";
            status.className = "text-red-400 text-sm mt-3";
            console.error("EmailJS Error:", error);

            setTimeout(() => (status.textContent = ""), 5000);
          }
        );
    });
  }
});