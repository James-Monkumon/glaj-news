import React, { useState } from 'react';
import { Shell } from '../components/layout/SiteLayout';
import { request } from '../api';

/* CONTACT PAGE */

export function Contact() {
  const [message, setMessage] = useState('');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);

    try {
      await request('/contact', {
        method: 'POST',
        body: JSON.stringify(Object.fromEntries(data)),
      });

      setMessage('Thank you. Your message has been received.');
      form.reset();
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  return (
    <Shell>
      <main className="container page contact">
        <h1>Contact GLAJ News</h1>

        <form className="editor" onSubmit={submit}>
          <label>Name<input name="name" required /></label>
          <label>Email<input name="email" type="email" required /></label>
          <label>Subject<input name="subject" /></label>
          <label>
            Message
            <textarea name="message" required rows={6} />
          </label>

          <button className="primary">Send message</button>

          {message && <p>{message}</p>}
        </form>
      </main>
    </Shell>
  );
}
