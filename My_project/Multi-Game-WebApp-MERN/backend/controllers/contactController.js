const mongoose = require('mongoose');
const Contact = require('../models/Contact');
const Newsletter = require('../models/Newsletter');
const { sendContactEmail, sendReplyEmail, sendContactConfirmationEmail } = require('../utils/sendEmail');
const { isValidEmail } = require('../utils/validators');

// Submit a contact message
const submitContact = async (req, res) => {
  try {
    const { name, email, subject, message } = req.body || {};

    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: 'Name is required' });
    }

    if (!email || !isValidEmail(email)) {
      return res.status(400).json({ message: 'Please provide a valid email address' });
    }

    if (!subject || !String(subject).trim()) {
      return res.status(400).json({ message: 'Subject is required' });
    }

    if (!message || !String(message).trim()) {
      return res.status(400).json({ message: 'Message is required' });
    }

    const cleanData = {
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      subject: String(subject).trim(),
      message: String(message).trim()
    };

    // Save contact message in database
    const contactRecord = await Contact.create(cleanData);

    // Send email directly to the platform inbox
    let emailResult = null;
    try {
      emailResult = await sendContactEmail(cleanData);
      contactRecord.email_sent = true;
      await contactRecord.save();
    } catch (mailError) {
      console.error('Failed to send contact notification email:', mailError.message);
      // Message is still saved in DB even if SMTP fails
    }

    // Automatically send acknowledgment receipt to inquirer
    try {
      await sendContactConfirmationEmail(cleanData);
    } catch (ackError) {
      console.warn('Failed to send acknowledgment email to user:', ackError.message);
    }

    res.status(201).json({
      success: true,
      message: 'Your message has been sent successfully! A confirmation email has been sent to your inbox.',
      previewUrl: emailResult?.previewUrl || null
    });
  } catch (error) {
    console.error('Error handling contact submission:', error);
    res.status(500).json({ message: 'Server error processing contact message' });
  }
};

// Get all contact messages (for Admin review)
const getContactMessages = async (req, res) => {
  try {
    const messages = await Contact.find().sort({ createdAt: -1 });
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching contact messages' });
  }
};

// Reply to a contact message
const replyContact = async (req, res) => {
  try {
    const { messageId, replySubject, replyMessage } = req.body || {};

    if (!messageId || !mongoose.Types.ObjectId.isValid(messageId)) {
      return res.status(400).json({ message: 'Valid Message ID is required' });
    }

    if (!replyMessage || !String(replyMessage).trim()) {
      return res.status(400).json({ message: 'Reply message cannot be empty' });
    }

    const contact = await Contact.findById(messageId);
    if (!contact) {
      return res.status(404).json({ message: 'Contact message not found' });
    }

    const result = await sendReplyEmail({
      to: contact.email,
      toName: contact.name,
      subject: replySubject || `Re: ${contact.subject}`,
      replyMessage: String(replyMessage).trim(),
      originalMessage: contact.message
    });

    // Mark inquiry as responded so admins preserve reply history
    contact.status = 'responded';
    await contact.save();

    res.json({
      success: true,
      message: `Reply sent successfully to ${contact.email}!`,
      messageId: result?.messageId,
      contact
    });
  } catch (error) {
    console.error('Error replying to contact inquiry:', error);
    res.status(500).json({ message: error.message || 'Failed to send reply email' });
  }
};

// Delete a contact message (Admin)
const deleteContactMessage = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Contact message not found' });
    }
    const deleted = await Contact.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Contact message not found' });
    }
    res.json({ message: 'Contact inquiry deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete contact inquiry' });
  }
};

// Subscribe to newsletter
const subscribeNewsletter = async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!isValidEmail(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }

    const existing = await Newsletter.findOne({ email });
    if (existing) {
      return res.json({ alreadySubscribed: true, message: 'You are already subscribed to ENDGAME updates!' });
    }

    await Newsletter.create({ email });
    res.status(201).json({ message: 'Subscribed to ENDGAME newsletter!' });
  } catch (error) {
    console.error('Newsletter error:', error);
    res.status(500).json({ message: 'Could not subscribe at the moment' });
  }
};

module.exports = {
  submitContact,
  getContactMessages,
  replyContact,
  deleteContactMessage,
  subscribeNewsletter
};
