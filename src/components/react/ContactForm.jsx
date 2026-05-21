import React, { useState } from 'react';
import { Button } from "@/components/ui/button";

export default function ContactForm() {
  const [form, setForm] = useState({ name: '', email: '', tel: '', message: '' });
  const [status, setStatus] = useState('idle'); // idle | submitting | success | error

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus('submitting');
    // 実送信ロジックはお客様環境で設定してください
    // ここでは擬似的に成功応答
    setTimeout(() => {
      setStatus('success');
      setForm({ name: '', email: '', tel: '', message: '' });
    }, 800);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-xl mx-auto">
      <div>
        <label htmlFor="name" className="block text-sm font-medium mb-2">お名前 <span className="text-red-500">*</span></label>
        <input
          type="text"
          id="name"
          name="name"
          required
          value={form.name}
          onChange={handleChange}
          className="w-full px-4 py-3 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>
      <div>
        <label htmlFor="email" className="block text-sm font-medium mb-2">メールアドレス <span className="text-red-500">*</span></label>
        <input
          type="email"
          id="email"
          name="email"
          required
          value={form.email}
          onChange={handleChange}
          className="w-full px-4 py-3 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>
      <div>
        <label htmlFor="tel" className="block text-sm font-medium mb-2">電話番号</label>
        <input
          type="tel"
          id="tel"
          name="tel"
          value={form.tel}
          onChange={handleChange}
          className="w-full px-4 py-3 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>
      <div>
        <label htmlFor="message" className="block text-sm font-medium mb-2">お問い合わせ内容 <span className="text-red-500">*</span></label>
        <textarea
          id="message"
          name="message"
          required
          rows={6}
          value={form.message}
          onChange={handleChange}
          className="w-full px-4 py-3 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>
      <Button type="submit" disabled={status === 'submitting'} className="w-full">
        {status === 'submitting' ? '送信中...' : '送信する'}
      </Button>
      {status === 'success' && (
        <p className="text-green-600 text-center">送信ありがとうございました。内容を確認の上ご連絡いたします。</p>
      )}
      {status === 'error' && (
        <p className="text-red-600 text-center">送信に失敗しました。時間をおいて再度お試しください。</p>
      )}
    </form>
  );
}
